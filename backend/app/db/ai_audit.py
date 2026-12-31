"""SQLite simulation ledger. A reservation survives timeout, crash and restart."""
from contextlib import closing, contextmanager
import json
from pathlib import Path
import sqlite3
import time
from uuid import uuid4


class QuotaExceeded(Exception):
    pass


class DuplicateRequest(Exception):
    pass


class PendingReview(Exception):
    """A previous job still needs completion or operator reconciliation."""


class AuditLedger:
    def __init__(self, path: Path):
        self.path = path.resolve()

    @contextmanager
    def _db(self, mode="rw"):
        with closing(sqlite3.connect(self.path.as_uri() + "?mode=" + mode, uri=True)) as db:
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA foreign_keys=ON")
            with db:
                yield db

    def prepare(self):
        # Dedicated private file. Never initialize application or wallet tables.
        with self._db("rwc") as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS provider_pause(
                  id INTEGER PRIMARY KEY CHECK(id=1), resume INTEGER NOT NULL);
                CREATE TABLE IF NOT EXISTS ai_calls(
                  id TEXT PRIMARY KEY, owner TEXT NOT NULL, actor TEXT NOT NULL,
                  request_id TEXT NOT NULL, payload TEXT NOT NULL, scheduled INTEGER NOT NULL,
                  UNIQUE(owner, request_id));
                CREATE TABLE IF NOT EXISTS ai_attempts(
                  call_id TEXT PRIMARY KEY REFERENCES ai_calls(id), started INTEGER NOT NULL,
                  status TEXT NOT NULL, elapsed_ms INTEGER, response TEXT);
                CREATE TABLE IF NOT EXISTS scheduled_snapshots(
                  owner TEXT NOT NULL, snapshot TEXT NOT NULL,
                  call_id TEXT NOT NULL REFERENCES ai_calls(id), PRIMARY KEY(owner,snapshot));
                CREATE INDEX IF NOT EXISTS attempt_time ON ai_attempts(started);
            """)

    def _reserve(self, owner, actor, request_id, body, scheduled, snapshot):
        # Only the bot's validated public payload enters this private store.
        with self._db() as db:
            db.execute("BEGIN IMMEDIATE")
            now = int(time.time())
            if db.execute("SELECT 1 FROM provider_pause WHERE resume>?", (now,)).fetchone():
                raise QuotaExceeded()
            if db.execute("SELECT 1 FROM ai_calls WHERE owner=? AND request_id=?",
                          (owner, request_id)).fetchone():
                raise DuplicateRequest()
            if scheduled and db.execute(
                    "SELECT 1 FROM scheduled_snapshots WHERE owner=? AND snapshot=?",
                    (owner, snapshot)).fetchone():
                raise DuplicateRequest()
            if db.execute("""
                SELECT 1 FROM ai_attempts JOIN ai_calls ON id=call_id
                WHERE owner=? AND status='pending' LIMIT 1""", (owner,)).fetchone():
                raise PendingReview()
            minute, daily, category = db.execute("""
              SELECT count(*) FILTER (WHERE started>?),
                     count(*) FILTER (WHERE started>?),
                     count(*) FILTER (WHERE started>? AND scheduled=?)
              FROM ai_attempts JOIN ai_calls ON id=call_id WHERE started>?""",
              (now-60, now-86400, now-86400, scheduled, now-86400)).fetchone()
            if minute >= 20 or daily >= 50 or category >= (24 if scheduled else 16):
                raise QuotaExceeded()
            key = uuid4().hex
            db.execute("INSERT INTO ai_calls VALUES(?,?,?,?,?,?)",
                       (key, owner, actor, request_id, json.dumps(body), scheduled))
            db.execute("INSERT INTO ai_attempts(call_id, started, status) VALUES(?,?,'pending')",
                       (key, now))
            if scheduled:
                db.execute("INSERT INTO scheduled_snapshots VALUES(?,?,?)", (owner, snapshot, key))
            return key

    def _finish(self, key, status, elapsed_ms, response=None, pause_until=None):
        with self._db() as db:
            if pause_until is not None:
                db.execute("""INSERT INTO provider_pause VALUES(1,?)
                              ON CONFLICT(id) DO UPDATE SET resume=max(resume,excluded.resume)""",
                           (pause_until,))
            changed = db.execute("""
              UPDATE ai_attempts SET status=?,elapsed_ms=?,response=?
              WHERE call_id=? AND status='pending'""",
              (status, elapsed_ms, json.dumps(response) if response else None, key))
            if changed.rowcount != 1:
                raise RuntimeError("Missing pending reservation")

    def _history(self, owner):
        with self._db("ro") as db:
            return [dict(r) for r in db.execute("""
              SELECT request_id, scheduled, started, status, elapsed_ms, payload, response FROM ai_calls
              JOIN ai_attempts ON call_id=id WHERE owner=?
              ORDER BY started DESC, ai_attempts.rowid DESC LIMIT 20""", (owner,))]
