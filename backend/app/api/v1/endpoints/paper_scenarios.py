"""EP-02/03: one immutable, reviewed snapshot per paper exercise. No execution adapter."""
import json
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP
from typing import Annotated, Literal
from uuid import UUID, uuid4, uuid5, NAMESPACE_URL

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, StringConstraints, model_validator
from sqlalchemy import insert, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.accounts import members
from app.db.plans import audit_events, evidence_editions, transaction_plans as plans
from app.db.session import get_db
from .account import from_frontend
from .workspace_plans import (
    PlanCreate, _now, _utc, get_plan, get_workspace_member, submit_plan,
)

router = APIRouter(prefix="/workspaces/{workspace_id}/paper")
Pair = Literal["XAUUSD", "EURUSD", "BTCUSD", "ETHUSD", "SOLUSD", "XRPUSD",
               "DOGEUSD", "ADAUSD", "BNBUSD", "BCHUSD", "LTCUSD", "LINKUSD",
               "AVAXUSD", "DOTUSD", "XLMUSD", "HBARUSD"]
Amount = Annotated[str, StringConstraints(pattern=r"^(0|[1-9][0-9]{0,8})(\.[0-9]{1,8})?$")]
CENT = Decimal("0.01")


class Scenario(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: Literal["buy", "bid", "ask", "bot"]
    analysis: Annotated[str, StringConstraints(strip_whitespace=True, min_length=8, max_length=500)]
    quantity: Amount
    price: Amount
    limit: Amount | None = None

    @model_validator(mode="after")
    def validate_terms(self):
        if (self.action == "buy") != (self.limit is None):
            raise ValueError("Bids, asks and bot drafts require a limit.")
        for price in [self.price, self.limit or self.price]:
            cost = Decimal(price) * Decimal(self.quantity)
            if cost < CENT or cost * Decimal("1.001") > 10000:
                raise ValueError("Check quantity and price against the exercise cap.")
        return self


class PaperPlan(PlanCreate):
    paper_v1: Scenario
    symbol: Pair


class Confirmation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    plan_id: UUID


def analyst(member: dict = Depends(get_workspace_member)):
    if member["role"] not in ("analyst", "owner"):
        raise HTTPException(403, "Only analysts and owners can run paper scenarios.")
    return member


def lock_author(db, member):
    db.execute(select(members.c.user_id).where(
        members.c.workspace_id == member["workspace_id"],
        members.c.user_id == member["user_id"],
    ).with_for_update()).one()


@router.post("/{symbol}", status_code=201)
def submit(workspace_id: str, symbol: Pair, body: Scenario, request: Request,
           response: Response, member: dict = Depends(analyst), db: Session = Depends(get_db)):
    from_frontend(request)
    lock_author(db, member)
    edition = str(uuid4())
    now = _now()
    measures = [["Pair", symbol], ["Action", body.action], ["Quantity", body.quantity],
                ["Example USD", body.price], ["Fee", "0.10%"]]
    if body.limit:
        measures.append(["Limit USD", body.limit])
    db.execute(insert(evidence_editions).values(
        edition_id=edition, workspace_id=workspace_id, created_by=member["user_id"],
        created_at=now, observed_at=now, source="Paper exercise v1 - user inputs",
        measures=json.dumps(measures), href="/evidence/"+symbol.lower(),
    ))
    plan = PaperPlan(summary=f"Paper {symbol} {body.action} | {body.analysis}",
                     evidence_edition_ids=[edition], paper_v1=body, symbol=symbol)
    return submit_plan(workspace_id, plan, request, response, member, db)


def snapshot(workspace_id, symbol, member, db):
    # Only server-constructed payloads have the typed extension. Ordinary plans
    # and demo decisions cannot be used even if their summaries look similar.
    row = db.execute(select(plans).where(
        plans.c.workspace_id == workspace_id, plans.c.submitted_by == member["user_id"],
        plans.c.summary.startswith(f"Paper {symbol} "),
    ).order_by(plans.c.submitted_at.desc(), plans.c.plan_id.desc()).limit(1)).first()
    if not row or "paper_v1" not in json.loads(row.payload):
        return {"status": "empty"}
    plan = PaperPlan.model_validate_json(row.payload)
    detail = get_plan(workspace_id, row.plan_id, member, db)
    if (plan.symbol != symbol or plan.summary != row.summary or
            plan.evidence_edition_ids != detail.evidence_edition_ids or len(detail.evidence_editions) != 1):
        raise HTTPException(409, "Analysis version mismatch.")
    terms = plan.paper_v1
    decision = detail.decision
    expires = _utc(row.submitted_at) + timedelta(hours=24)
    event = str(uuid5(NAMESPACE_URL, "trade:paper:v1:" + row.plan_id))
    recorded = db.scalar(select(audit_events.c.action).where(audit_events.c.event_id == event))
    state = "pending"
    if recorded:
        state = "recorded"
    elif expires <= _now():
        state = "expired"
    elif decision and decision["reviewer_id"] != member["user_id"]:
        state = decision["outcome"]
    price = Decimal(terms.price)
    result = "filled"
    if terms.action == "bot":
        result = "bot_draft"
    elif terms.limit is not None:
        limit = Decimal(terms.limit)
        if (terms.action == "bid" and price > limit) or (terms.action == "ask" and price < limit):
            result = "unfilled"
    gross = price * Decimal(terms.quantity) if result == "filled" else Decimal(0)
    fee = (gross / 1000).quantize(CENT, rounding=ROUND_HALF_UP)
    total = gross.quantize(CENT, rounding=ROUND_HALF_UP) + (-fee if terms.action == "ask" else fee)
    return dict(plan_id=row.plan_id, status=state, expires=expires, terms=terms,
                result=result, fee=str(fee), total=str(total),
                event_id=event)


@router.get("/{symbol}")
def preview(workspace_id: str, symbol: Pair, response: Response,
            member: dict = Depends(analyst), db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return snapshot(workspace_id, symbol, member, db)


@router.post("/{symbol}/confirm")
def confirm(workspace_id: str, symbol: Pair, body: Confirmation, request: Request,
            member: dict = Depends(analyst), db: Session = Depends(get_db)):
    from_frontend(request)
    lock_author(db, member)
    data = snapshot(workspace_id, symbol, member, db)
    if data["status"] != "approved" or data["plan_id"] != str(body.plan_id):
        raise HTTPException(409, "A current, unused approval for this pair is required.")
    try:
        db.execute(insert(audit_events).values(
            event_id=data["event_id"], workspace_id=workspace_id, actor_id=member["user_id"],
            action="paper.v1."+data["result"], target=data["plan_id"],
        ))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "This exercise could not be recorded.")
    return {**data, "status": "recorded"}
