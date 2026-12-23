"""Async AI tasks: research memo generation, signal generation, summarization."""

from datetime import date
import json
import subprocess

from app.core.config import settings
from app.worker import celery_app


@celery_app.task(bind=True, name="ai.generate_research_memo")
def generate_research_memo_task(self, instrument_id: str, research_question: str):
    """Background task not implemented; use POST /api/v1/ai/research."""
    raise RuntimeError(
        "ai.generate_research_memo is not implemented; use /api/v1/ai/research"
    )


@celery_app.task(bind=True, name="ai.generate_signal")
def generate_signal_task(self, instrument_id: str, strategy_family: str):
    """Background task not implemented; use POST /api/v1/ai/signal."""
    raise RuntimeError(
        "ai.generate_signal is not implemented; use /api/v1/ai/signal"
    )


@celery_app.task(bind=True, name="ai.run_backtest")
def run_backtest_task(self, strategy_id: str, start_date: str, end_date: str):
    """Replay the configured futures archive over inclusive UTC dates."""
    if strategy_id != "futures-vwap":
        raise ValueError("Supported backtest strategy: futures-vwap")
    if not settings.CPP_ENGINE_ENABLED:
        raise RuntimeError("Enable CPP_ENGINE_ENABLED on the research worker to run futures replay")
    start, end = date.fromisoformat(start_date), date.fromisoformat(end_date)
    if start > end:
        raise ValueError("start_date must be on or before end_date")
    archive = settings.MARKET_DATA_DIR / "futures-bars.jsonl"
    result = subprocess.run(
        [settings.CPP_ENGINE_PATH, "replay", "--input", str(archive), "--summary-only",
         "--from-date", start.isoformat(), "--through-date", end.isoformat()],
        capture_output=True, text=True, timeout=600,
    )
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or "futures replay failed")
    return {
        "task_id": self.request.id,
        "strategy_id": strategy_id,
        "status": "completed",
        "report": json.loads(result.stdout)["report"],
    }
