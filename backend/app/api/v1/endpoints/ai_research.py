"""AI research endpoints — research assistance, not trade advice.

All AI outputs carry evidence classification labels per docs/AI_QUANT_STRATEGY.md.
Human review is required before any action is taken on AI output.
"""

import hashlib
import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import openrouter
from app.ai.paper_trade import paper_request
from app.ai.openrouter import AIProviderError
from app.ai.research import (
    CHAT_HISTORY_TURNS,
    EVIDENCE_DISCLAIMER,
    ChatOutput,
    MemoOutput,
    PROMPT_VERSION,
    SummaryOutput,
    build_chat_messages,
    build_memo_messages,
    build_summarize_messages,
    generation_metadata,
    parse_json_object,
    with_disclaimer,
)
from app.core.config import settings
from app.core.paper_access import check_grant
from app.core.security import get_current_user, require_researcher
from app.db.research import research_records, save_record
from app.db.session import get_db
from app.schemas.ai_research import (
    ResearchMemoRequest,
    ResearchMemoResponse,
    SignalRequest,
    SignalResponse,
    SummarizeRequest,
    SummarizeResponse,
    ChatRequest,
    ChatResponse,
)
from app.strategies.baseline import (
    Signal,
    TrendFollowingSignal,
    MeanReversionSignal,
)
from app.strategies.cost_model import DEFAULT_COST_MODEL

router = APIRouter()


def require_paper_bot(
    x_paper_owner: str | None = Header(None),
    user: dict = Depends(get_current_user),
):
    """A signed, expiring delegation for one account, never a browser-supplied owner."""
    owner = user.get("owner_id")
    actor = user.get("sub")
    try:
        valid_owner = isinstance(owner, str) and str(uuid.UUID(owner)) == owner
    except ValueError:
        valid_owner = False
    if (user.get("role") != "paper_bot" or not valid_owner or owner != x_paper_owner
            or not isinstance(actor, str) or not actor.strip()
            or type(user.get("exp")) is not int
            or user["exp"] <= datetime.now(timezone.utc).timestamp()):
        raise HTTPException(403, "Account delegation required.")
    check_grant(owner)
    return user


def _save_memo(db, record_id, kind, user, payload, conversation_id=None):
    # Keep legacy records in their original namespace. An actor may serve many
    # accounts, so only the signed owner is used for storage and cache lookup.
    if user.get("role") == "paper_bot":
        # A provider call may have outlived the grant or the delegation.
        if user["exp"] <= datetime.now(timezone.utc).timestamp():
            raise HTTPException(403, "Account delegation expired.")
        check_grant(user["owner_id"])
        kind = "personal_" + kind
        payload = {**payload, "generation": {**payload["generation"], "actor": user["sub"]}}
        user = {"sub": user["owner_id"]}
    save_record(db, record_id, kind, user, payload, conversation_id=conversation_id)


def _public_sample(sample, user):
    if user.get("role") != "paper_bot":
        return sample
    generation = {k: v for k, v in sample["generation"].items() if k != "actor"}
    return {**sample, "generation": generation}


def _complete(user, messages):
    try:
        return openrouter.complete_chat(messages, subject=user["sub"])
    except AIProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from None


def _validated_output(completion, model):
    try:
        return model.model_validate(parse_json_object(completion.content))
    except (ValueError, ValidationError):
        raise HTTPException(
            status_code=502,
            detail="AI provider returned an invalid response.",
        ) from None


def _conversation_history(db: Session, conversation_id: str, user: dict) -> list[dict[str, str]]:
    rows = db.execute(
        select(research_records.c.payload)
        .where(
            research_records.c.conversation_id == conversation_id,
            research_records.c.kind == "chat_turn",
            research_records.c.submitted_by == user["sub"],
        )
        .order_by(research_records.c.created_at.desc(), research_records.c.record_id.desc())
        .limit(CHAT_HISTORY_TURNS)
    ).scalars().all()
    # End the history SELECT transaction before save_record opens db.begin().
    db.rollback()
    history: list[dict[str, str]] = []
    for payload in reversed(rows):
        if not isinstance(payload, dict):
            continue
        message = payload.get("message")
        reply = payload.get("reply")
        text = reply.get("response") if isinstance(reply, dict) else None
        if isinstance(message, str) and isinstance(text, str):
            history.append({"role": "user", "content": message})
            history.append({"role": "assistant", "content": text})
    return history


@router.post(
    "/ai/research",
    response_model=ResearchMemoResponse,
    summary="Generate AI-assisted research memo draft",
)
def generate_research_memo(
    request: ResearchMemoRequest,
    user: dict = Depends(require_researcher),
    db: Session = Depends(get_db),
):
    """Draft a research memo using AI. Output is a hypothesis, not a trade signal."""
    memo_id = f"MEMO-{uuid.uuid4().hex.upper()}"
    completion = _complete(user, build_memo_messages(request))
    output = _validated_output(completion, MemoOutput)
    now = datetime.now(timezone.utc)
    memo = ResearchMemoResponse(
        memo_id=memo_id,
        instrument_id=request.instrument_id,
        title=output.title,
        executive_summary=with_disclaimer(output.executive_summary),
        bull_case=output.bull_case,
        base_case=output.base_case,
        bear_case=output.bear_case,
        invalidation_conditions=output.invalidation_conditions,
        confidence=output.confidence,
        evidence_classification=request.evidence_classification,
        sources=output.sources,
        generated_at=now,
        model_used=completion.model,
        research_only=True,
        not_financial_advice=True,
        human_review_required=True,
    )
    _save_memo(db, memo_id, "memo", user, {
        **memo.model_dump(mode="json"),
        "generation": generation_metadata(completion),
    })
    return memo


@router.post("/ai/paper/research", response_model=ResearchMemoResponse)
def personal_memo(
    request: ResearchMemoRequest,
    bot: dict = Depends(require_paper_bot),
    db: Session = Depends(get_db),
):
    return generate_research_memo(request, bot, db)


def _sample_query(user):
    personal = user.get("role") == "paper_bot"
    subject = user.get("owner_id" if personal else "sub")
    if not isinstance(subject, str) or not subject.strip():
        raise HTTPException(403, "Researcher identity required.")
    records = research_records.c
    return select(records.payload).where(
        records.kind == ("personal_mock_trade" if personal else "mock_trade"),
        records.submitted_by == subject,
    ).order_by(records.created_at.desc(), records.record_id.desc())


@router.post("/ai/mock-trades", summary="Generate or replay the synthetic BTC/USD memo")
def run_mock_trade(
    refresh: bool = False,
    cache_only: bool = False,
    user: dict = Depends(require_researcher),
    db: Session = Depends(get_db),
):
    query = _sample_query(user)
    if refresh and cache_only:
        raise HTTPException(422, "Choose either refresh or cache_only.")
    request = paper_request()
    messages = build_memo_messages(request)
    # Reuse the indexed conversation_id as a lookup key within this record kind.
    fingerprint = json.dumps(
        [messages, PROMPT_VERSION, settings.AI_PROVIDER, settings.AI_MODEL,
         settings.OPENROUTER_BASE_URL, settings.OPENROUTER_MAX_TOKENS],
        sort_keys=True,
    )
    key = "paper:" + hashlib.sha256(fingerprint.encode()).hexdigest()
    if not refresh:
        with db.begin():
            previous = db.scalar(query.where(research_records.c.conversation_id == key).limit(1))
        if previous is not None:
            return {"cached": True, "sample": _public_sample(previous, user)}
        if cache_only:
            raise HTTPException(404, "No matching sample.")

    # Release the read transaction before waiting for the provider.
    completion = _complete(user, messages)
    memo = _validated_output(completion, MemoOutput)
    sample_id = "PAPER-" + uuid.uuid4().hex
    sample = {
        "id": sample_id,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "input": request.model_dump(mode="json"),
        "output": memo.model_dump(mode="json"),
        "generation": generation_metadata(completion),
        "requested_model": settings.AI_MODEL,
        "simulation": True,
        "research_only": True,
        "human_review_required": True,
        "not_financial_advice": True,
    }
    _save_memo(db, sample_id, "mock_trade", user, sample, conversation_id=key)
    return {"cached": False, "sample": sample}


@router.post("/ai/paper/mock-trades")
def personal_mock_trade(
    refresh: bool = False,
    cache_only: bool = False,
    bot: dict = Depends(require_paper_bot),
    db: Session = Depends(get_db),
):
    return run_mock_trade(refresh, cache_only, bot, db)


@router.get("/ai/paper/mock-trades")
def personal_mock_history(
    limit: int = Query(10, ge=1, le=50),
    offset: int = Query(0, ge=0),
    bot: dict = Depends(require_paper_bot),
    db: Session = Depends(get_db),
):
    return mock_trade_history(limit, offset, bot, db)


@router.get("/ai/mock-trades", summary="Read your saved paper trade inputs and outputs, newest first")
def mock_trade_history(
    limit: int = Query(10, ge=1, le=50),
    offset: int = Query(0, ge=0),
    user: dict = Depends(require_researcher),
    db: Session = Depends(get_db),
):
    rows = db.scalars(_sample_query(user).limit(limit + 1).offset(offset)).all()
    return {"samples": [_public_sample(row, user) for row in rows[:limit]], "next_offset": offset + limit if len(rows) > limit else None}


@router.post(
    "/ai/signal",
    response_model=SignalResponse,
    summary="Generate AI-assisted trading signal (human review required)",
)
def generate_signal(
    request: SignalRequest,
    user: dict = Depends(require_researcher),
    db: Session = Depends(get_db),
):
    """Generate a signal suggestion using baseline strategies.

    Supports trend and mean_reversion strategy families.
    Human review required before any action.
    """
    signal_id = f"SIG-{uuid.uuid4().hex.upper()}"
    now = datetime.now(timezone.utc)

    prices = request.prices or []
    timestamps = request.timestamps or []

    if not prices:
        signal = SignalResponse(
            currency=request.currency,
            signal_id=signal_id,
            instrument_id=request.instrument_id,
            side=None,
            strength=0.0,
            reasoning=(
                f"No price data provided for {request.instrument_id}. "
                f"Cannot compute {request.strategy_family} signal. "
                f"Human review required. {EVIDENCE_DISCLAIMER}"
            ),
            evidence_classification="HYPOTHESIS",
            suggested_plan=None,
            human_review_required=True,
            generated_at=now,
            strategy_family=request.strategy_family,
            cost_model_version=DEFAULT_COST_MODEL.version,
        )
        save_record(db, signal_id, "signal", user, signal.model_dump(mode="json"))
        return signal

    strategy_family = request.strategy_family.lower()

    if strategy_family == "trend":
        signal_obj = TrendFollowingSignal().compute(
            request.instrument_id, prices, timestamps, DEFAULT_COST_MODEL
        )
    elif strategy_family == "mean_reversion":
        signal_obj = MeanReversionSignal().compute(
            request.instrument_id, prices, timestamps, DEFAULT_COST_MODEL
        )
    else:
        # Unsupported family - return HOLD
        signal_obj = Signal(
            request.instrument_id, strategy_family, "HOLD", 0.0, prices[-1],
            now.isoformat(), DEFAULT_COST_MODEL,
            reasoning=(
                f"Strategy family '{request.strategy_family}' not implemented. "
                f"Supported: trend, mean_reversion. {EVIDENCE_DISCLAIMER}"
            ),
        )

    signal = SignalResponse(
        currency=request.currency,
        signal_id=signal_id,
        instrument_id=signal_obj.instrument_id,
        side=signal_obj.side,
        strength=signal_obj.strength,
        reasoning=signal_obj.reasoning,
        evidence_classification=signal_obj.evidence_classification,
        suggested_plan=signal_obj.suggested_plan,
        human_review_required=True,
        generated_at=now,
        strategy_family=signal_obj.strategy_family,
        cost_model_version=signal_obj.cost_model.version,
    )
    save_record(db, signal_id, "signal", user, signal.model_dump(mode="json"))
    return signal


@router.post(
    "/ai/summarize",
    response_model=SummarizeResponse,
    summary="Summarize texts into research findings",
)
def summarize_texts(
    request: SummarizeRequest,
    user: dict = Depends(require_researcher),
    db: Session = Depends(get_db),
):
    """Summarize source texts into key research points."""
    summary_id = f"SUM-{uuid.uuid4().hex.upper()}"
    completion = _complete(user, build_summarize_messages(request))
    output = _validated_output(completion, SummaryOutput)
    now = datetime.now(timezone.utc)
    summary = SummarizeResponse(
        summary_id=summary_id,
        summary=with_disclaimer(output.summary),
        key_points=output.key_points,
        evidence_classification="HYPOTHESIS",
        generated_at=now,
        model_used=completion.model,
        research_only=True,
        not_financial_advice=True,
        human_review_required=True,
    )
    save_record(db, summary_id, "summary", user, {
        **summary.model_dump(mode="json"),
        "generation": generation_metadata(completion),
    })
    return summary


@router.post(
    "/ai/chat",
    response_model=ChatResponse,
    summary="Conversational research assistant",
)
def ai_chat(
    request: ChatRequest,
    user: dict = Depends(require_researcher),
    db: Session = Depends(get_db),
):
    """Chat with AI research assistant. Outputs require human verification."""
    conversation_id = request.conversation_id or f"CHAT-{uuid.uuid4().hex.upper()}"
    history = (
        _conversation_history(db, conversation_id, user)
        if request.conversation_id
        else []
    )
    completion = _complete(user, build_chat_messages(request, history))
    output = _validated_output(completion, ChatOutput)
    response = ChatResponse(
        response=with_disclaimer(output.response),
        conversation_id=conversation_id,
        evidence_classification="HYPOTHESIS",
        sources=output.sources,
        model_used=completion.model,
        research_only=True,
        not_financial_advice=True,
        human_review_required=True,
    )
    save_record(db, uuid.uuid4().hex, "chat_turn", user,
                {"message": request.message,
                 "reply": response.model_dump(mode="json"),
                 "generation": generation_metadata(completion)},
                conversation_id=conversation_id)
    return response
