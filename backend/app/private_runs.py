"""Durable synthetic research queue. Run one job with python -m app.private_runs."""

from concurrent.futures import ThreadPoolExecutor
from threading import Event
import logging
import subprocess
import time
from uuid import uuid4

from sqlalchemy import (Boolean, Column, ForeignKeyConstraint, Integer, JSON, String,
                        Table, UniqueConstraint, and_, func, insert, or_, select, update)
from sqlalchemy.exc import IntegrityError

from app.db.accounts import members, metadata
from app.db.session import SessionLocal
from app.pair_replay import run_pair


def membership_key():
    return ForeignKeyConstraint(["workspace_id", "user_id"],
                                ["workspace_members.workspace_id", "workspace_members.user_id"])


grants = Table(
    "pair_worker_grants", metadata,
    Column("workspace_id", String(36), primary_key=True),
    Column("user_id", String(36), primary_key=True),
    Column("enabled", Boolean, nullable=False, default=False),
    Column("can_export", Boolean, nullable=False, default=False),
    membership_key(),
)
jobs = Table(
    "pair_worker_jobs", metadata,
    Column("job_id", String(36), primary_key=True),
    Column("workspace_id", String(36), nullable=False),
    Column("user_id", String(36), nullable=False),
    Column("request_key", String(80), nullable=False),
    Column("fixture", String(40), nullable=False),
    Column("state", String(16), nullable=False, index=True),
    Column("attempt", Integer, nullable=False, default=0),
    Column("lease_until", Integer),
    Column("error", String(40)),
    Column("result", JSON),
    Column("evidence", JSON),
    UniqueConstraint("workspace_id", "user_id", "request_key"),
    membership_key(),
)


def allowed(db, workspace, user, *, export=False, lock=False):
    query = select(grants.c.can_export).join(members).where(
        grants.c.workspace_id == workspace, grants.c.user_id == user,
        grants.c.enabled.is_(True), members.c.status == "active",
        members.c.role.in_(("owner", "analyst")),
    )
    permission = db.scalar(query.with_for_update() if lock else query)
    return permission is not None and (not export or permission)


MAX_PENDING = 8
LEASE_SECONDS = 90


class QueueFull(Exception):
    pass


def enqueue(db, workspace, user, key, fixture):
    # Serialize quota checks on this grant, including on SQLite where FOR UPDATE is ignored.
    db.execute(update(grants).where(
        grants.c.workspace_id == workspace, grants.c.user_id == user,
    ).values(enabled=grants.c.enabled))
    scope = (jobs.c.workspace_id == workspace, jobs.c.user_id == user)
    existing = db.execute(select(jobs).where(*scope, jobs.c.request_key == key)).one_or_none()
    if existing is not None:
        return existing.job_id if existing.fixture == fixture else None
    pending = db.scalar(select(func.count()).select_from(jobs).where(
        *scope, jobs.c.state.in_(("queued", "running")),
    ))
    if pending >= MAX_PENDING:
        raise QueueFull
    job_id = str(uuid4())
    try:
        db.execute(insert(jobs).values(job_id=job_id, workspace_id=workspace, user_id=user,
                                       request_key=key, fixture=fixture, state="queued"))
        db.commit()
        return job_id
    except IntegrityError:
        db.rollback()
        existing = db.execute(select(jobs).where(
            jobs.c.workspace_id == workspace, jobs.c.user_id == user, jobs.c.request_key == key,
        )).one_or_none()
        if existing is None:
            raise
        return existing.job_id if existing.fixture == fixture else None


def _lock_job(db, query):
    # Reserve the SQLite writer before sampling the lease clock. Row-locking
    # databases instead wait for the selected job with SELECT FOR UPDATE.
    if db.get_bind().dialect.name == "sqlite":
        db.connection().exec_driver_sql("BEGIN IMMEDIATE")
    return db.execute(query.with_for_update()).first()


def _live_attempt(job_id, attempt, now):
    return and_(jobs.c.job_id == job_id, jobs.c.state == "running",
                jobs.c.attempt == attempt, jobs.c.lease_until > now)


def _renew(session, job_id, attempt, stop):
    while not stop.wait(LEASE_SECONDS / 3):
        with session.begin() as db:
            _lock_job(db, select(jobs.c.job_id).where(jobs.c.job_id == job_id))
            now = int(time.time())
            renewed = db.execute(update(jobs).where(
                _live_attempt(job_id, attempt, now)
            ).values(lease_until=now + LEASE_SECONDS))
            if not renewed.rowcount:
                break


def _run_with_lease(session, job, attempt):
    stop = Event()
    with ThreadPoolExecutor(max_workers=1) as pool:
        heartbeat = pool.submit(_renew, session, job.job_id, attempt, stop)
        try:
            return run_pair(job.fixture)
        finally:
            stop.set()
            heartbeat.result()


def process_one(session=SessionLocal):
    now = int(time.time())
    available = or_(jobs.c.state == "queued",
                    and_(jobs.c.state == "running", jobs.c.lease_until <= now))
    with session.begin() as db:
        job = _lock_job(db, select(jobs).where(available).order_by(jobs.c.job_id).limit(1))
        if job is None:
            return False
        attempt = job.attempt + 1
        claimed = db.execute(update(jobs).where(
            jobs.c.job_id == job.job_id, available, jobs.c.attempt == job.attempt,
        ).values(state="running", attempt=attempt, lease_until=int(time.time()) + LEASE_SECONDS))
        if not claimed.rowcount:
            return False
        authorized = allowed(db, job.workspace_id, job.user_id)

    # No database lock across replay. A crashed process loses its lease.
    values = dict(state="failed", error="ACCESS_REVOKED")
    if authorized and attempt > 3:
        values["error"] = "RETRIES_EXHAUSTED"
    elif authorized:
        try:
            result, evidence = _run_with_lease(session, job, attempt)
            values = dict(state="completed", error=None, result=result, evidence=evidence)
        except (ValueError, subprocess.CalledProcessError):
            values["error"] = "REPLAY_VERIFICATION_FAILED"
        except (KeyError, OSError, subprocess.TimeoutExpired):
            values = dict(state="queued" if attempt < 3 else "failed", error="WORKER_UNAVAILABLE")
        except Exception:
            logging.getLogger(__name__).exception("Unexpected replay failure for job %s", job.job_id)
            values = dict(state="failed", error="WORKER_ERROR")

    with session.begin() as db:
        _lock_job(db, select(jobs.c.job_id).where(jobs.c.job_id == job.job_id))
        if not allowed(db, job.workspace_id, job.user_id, lock=True):
            values = dict(state="failed", error="ACCESS_REVOKED")
        db.execute(update(jobs).where(
            _live_attempt(job.job_id, attempt, int(time.time()))
        ).values(lease_until=None, **values))
    return True


if __name__ == "__main__":
    process_one()
