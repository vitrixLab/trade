"""Start a single local synthetic paper desk with python paper_desk.py."""
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Event, Thread, Lock
import secrets
import time
import sqlite3

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, ConfigDict, Field
import uvicorn

from app.ai.demo_book import DemoBook
from app.db.ai_audit import DuplicateRequest, PendingReview, QuotaExceeded

HOST = "127.0.0.1:18791"
ASSETS = Path(__file__).parent / "paper_desk_assets"
SKIPS = (DuplicateRequest, PendingReview, QuotaExceeded)


class Command(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    action: str
    revision: int
    symbol: str = ""
    lots: int = Field(default=0, ge=0, le=1000000)
    side: str = ""
    order_id: str = ""


def create_app(path, *, host=HOST, scheduler=True):
    if host not in (HOST, "127.0.0.1:3000"):
        raise ValueError("Local paper desk only")
    book = DemoBook(path)
    token = secrets.token_urlsafe(32)
    stop = Event()
    quote_lock = Lock()
    refresh_after = 0.0

    def schedule():
        recovery_at = 0
        while not stop.wait(5):
            try:
                now = int(time.time())
                if now >= recovery_at:
                    book.recover_fixture(now)
                    recovery_at = now + 60
                book.research(now, scheduled=True)
            except (*SKIPS, sqlite3.Error):
                continue

    @asynccontextmanager
    async def lifespan(app):
        if not scheduler:
            yield
            return
        worker = Thread(target=schedule, daemon=True)
        worker.start()
        try:
            yield
        finally:
            stop.set()
            worker.join(timeout=5)

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.middleware("http")
    async def local(request: Request, call_next):
        h = request.headers
        if (h.get("host") != host or h.get("sec-fetch-site") == "cross-site"
                or (request.method == "POST" and (h.get("origin") != "http://" + host
                    or h.get("x-desk") != "simulation" or h.get("content-type") != "application/json"))
                or (request.url.path.startswith("/api/") and request.cookies.get("desk_session_" + host.split(":")[-1]) != token)):
            return JSONResponse({}, status_code=403)
        response = await call_next(request)
        response.headers.update({"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"})
        return response

    @app.get("/")
    def index():
        response = FileResponse(ASSETS / "index.html")
        response.set_cookie("desk_session_" + host.split(":")[-1], token, httponly=True, samesite="strict")
        return response

    @app.get("/desk.js")
    def script():
        return FileResponse(ASSETS / "desk.js", media_type="text/javascript")

    @app.get("/desk.css")
    def css():
        return FileResponse(ASSETS / "desk.css", media_type="text/css")

    @app.get("/api/book")
    def view():
        return book.view(int(time.time()))

    @app.get("/api/quotes")
    def quotes(request: Request):
        from app.ai.desk_quotes import fetch_quotes, SOURCE, MAX_AGE, QuoteUnavailable

        nonlocal refresh_after
        if request.headers.get("x-desk") != "simulation":
            return JSONResponse({}, status_code=403)
        if not quote_lock.acquire(blocking=False):
            return JSONResponse({"error": "Refresh already in progress."}, status_code=429)
        try:
            if time.monotonic() < refresh_after:
                return JSONResponse({"error": "Wait a few seconds before refreshing."}, status_code=429)
            refresh_after = time.monotonic() + 5
            snapshot = fetch_quotes()
            return {"source": SOURCE, **book.observe(snapshot, int(time.time()), MAX_AGE)}
        except (QuoteUnavailable, ValueError):
            return JSONResponse({"error": "Fresh quotes unavailable. Replay is unaffected."}, status_code=503)
        finally:
            quote_lock.release()

    @app.post("/api/command")
    def update(command: Command):
        now = int(time.time())
        try:
            if command.action == "research":
                book.research(now)
            else:
                book.change(now=now, **command.model_dump())
        except ValueError as exc:
            return JSONResponse({"error": str(exc)}, status_code=409)
        except SKIPS:
            return JSONResponse({"error": "Research paused by the quota or an unfinished run."}, status_code=429)
        return book.view(now)

    return app


if __name__ == "__main__":
    folder = Path(__file__).resolve().parents[1] / "build" / "paper-desk"
    folder.mkdir(parents=True, exist_ok=True)
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, choices=(18791, 3000), default=18791)
    parser.add_argument("--no-scheduler", action="store_true")
    args = parser.parse_args()
    desk = create_app(folder / "simulation.sqlite", host=f"127.0.0.1:{args.port}",
                      scheduler=not args.no_scheduler)
    uvicorn.run(desk, host="127.0.0.1", port=args.port, proxy_headers=False)
