"""Private workspace endpoints for the synthetic pair worker."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1.endpoints.account import from_frontend
from app.api.v1.endpoints.workspace_plans import get_workspace_member
from app.db.session import get_db
from app.private_runs import QueueFull, allowed, enqueue, jobs

router = APIRouter(prefix="/workspaces/{workspace_id}/pair-runs")


class Submission(BaseModel):
    fixture: Literal["synthetic-pair-success", "synthetic-replay-failure"]
    request_key: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")


def authorize(db, member, *, export=False):
    if not allowed(db, member["workspace_id"], member["user_id"], export=export):
        raise HTTPException(403, "Worker access denied")


@router.post("", status_code=202)
def submit(body: Submission, request: Request, member=Depends(get_workspace_member),
           db: Session = Depends(get_db)):
    from_frontend(request)
    authorize(db, member)
    try:
        job_id = enqueue(db, member["workspace_id"], member["user_id"], body.request_key, body.fixture)
    except QueueFull as exc:
        raise HTTPException(429, "Too many pending runs in this workspace") from exc
    if not job_id:
        raise HTTPException(409, "Request key already used for another input")
    return {"job_id": job_id}


def lookup(db, member, job_id, *, export=False):
    authorize(db, member, export=export)
    row = db.execute(select(jobs).where(
        jobs.c.workspace_id == member["workspace_id"], jobs.c.user_id == member["user_id"],
        jobs.c.job_id == job_id,
    )).one_or_none()
    if row is None:
        raise HTTPException(404, "Run unavailable")
    return row


@router.get("/{job_id}")
def status(job_id: str, member=Depends(get_workspace_member), db: Session = Depends(get_db)):
    row = lookup(db, member, job_id)
    return {"job_id": job_id, "state": row.state, "attempt": row.attempt,
            "fixture": row.fixture, "result": row.result, "error": row.error}


@router.get("/{job_id}/evidence")
def evidence(job_id: str, response: Response, member=Depends(get_workspace_member),
             db: Session = Depends(get_db)):
    row = lookup(db, member, job_id, export=True)
    if row.state != "completed":
        raise HTTPException(409, "Evidence unavailable")
    response.headers["Content-Disposition"] = 'attachment; filename="pair-evidence.json"'
    return row.evidence
