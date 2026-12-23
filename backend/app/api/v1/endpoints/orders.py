"""Order status endpoint (read-only, no execution).

All records in this endpoint are illustrative/development fixtures. They are
not durable, not broker-synchronized, and not authoritative portfolio truth.
Replace the in-memory store with database persistence before any production
use.
"""

from fastapi import APIRouter, Query, Depends, HTTPException
from typing import Optional, List
from datetime import datetime, timezone

from app.core.security import require_researcher

router = APIRouter()

# In-memory order store for development. Illustrative fixtures only — not a
# durable order ledger or broker-synchronized status feed.
_order_store: dict = {}

# Seed with one illustrative order. evidence_status=user_reported,
# provenance_status=unverified; not independently verified against any broker.
_order_store["ORD-USD-DEMO-001"] = {
    "schema_version": "1.0.0",
    "order_id": "ORD-USD-DEMO-001",
    "instrument_id": "INSTR-US-DEMO-001",
    "symbol": "DEMO",
    "side": "BUY",
    "quantity": 10,
    "price": "102.00",
    "status": "pending",
    "filled_quantity": 0,
    "average_fill_price": None,
    "time_in_force": "DAY",
    "currency": "USD",
    "evidence_status": "user_reported",
    "created_at": "2026-11-20T10:00:00-05:00",
    "updated_at": "2026-11-20T10:00:00-05:00",
    "source": {
        "provider": "user_reported",
        "record_url": None,
        "retrieved_at": "2026-11-20T10:00:00-05:00",
        "published_at": None,
        "provenance_status": "unverified",
        "raw_payload_id": None,
        "license_note": "Illustrative fixture only; not broker-verified.",
    },
    "quality": {
        "freshness": "unknown",
        "issues": ["User-reported; not independently verified against broker order book"],
    },
}


@router.get("/orders", summary="Retrieve order status records")
async def get_orders(
    instrument_id: Optional[str] = Query(None),
    status: Optional[str] = Query(
        None, pattern="^(pending|filled|partial|cancelled|expired)$"
    ),
    user: dict = Depends(require_researcher),
):
    """Return order records. Read-only — no order placement or modification.

    Every returned order is an illustrative development fixture
    (illustrative=true). None are durable or broker-verified.
    """
    results: List[dict] = []
    for order in _order_store.values():
        if instrument_id and order["instrument_id"] != instrument_id:
            continue
        if status and order["status"] != status:
            continue
        if order.get("currency") != "USD":
            raise HTTPException(503, "Order currency is unavailable or unsupported")
        results.append(order)

    return {
        "schema_version": "1.0.0",
        "illustrative": True,
        "data": results,
        "count": len(results),
        "filters": {"instrument_id": instrument_id, "status": status},
        "research_only": True,
        "autonomous_execution": False,
        "evidence_note": "All orders are user-reported illustrative fixtures unless evidence_status=verified.",
    }
