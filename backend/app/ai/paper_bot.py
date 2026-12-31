"""Single simulation tick. No order adapter, scheduler, credentials or network by default."""
from collections.abc import Callable
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from hashlib import sha256
import json
from pathlib import Path
import tempfile
import time
from uuid import UUID, uuid4

import httpx

from app.ai.free_provider import FreeProvider, ProviderPause, read_json
from app.ai.free_research import parse, payload
from app.ai.paper_proposal import PaperMarket, PaperWallet, plan_paper
from app.db.ai_audit import AuditLedger


FIXTURE_MODEL = "fixture/research:free"


@dataclass(frozen=True)
class Session:
    owner: UUID
    actor: UUID
    authorized: Callable[[UUID, UUID], bool]

    def check(self):
        if (not isinstance(self.owner, UUID) or not isinstance(self.actor, UUID)
                or self.authorized(self.owner, self.actor) is not True):
            raise PermissionError("Inactive demo grant")


def history(session, ledger):
    session.check()
    records = ledger._history(str(session.owner))
    session.check()
    return records


def _validated(data, model, symbols):
    if data["model"] != model or len(data["choices"]) != 1:
        raise ValueError("Unexpected model or count")
    choice = data["choices"][0]
    if choice["message"].get("role") != "assistant" or choice["message"].get("refusal") is not None:
        raise ValueError("Expected an assistant answer")
    if choice.get("finish_reason") != "stop" or any(
            name in choice["message"] for name in ("function_call", "tool_calls")):
        raise ValueError("Incomplete or tool output")
    content = choice["message"]["content"]
    ranked = parse(content, symbols)
    usage = data["usage"]
    if type(usage["cost"]) not in (int, Decimal) or usage["cost"] != 0:
        raise ValueError("Unknown or nonzero cost")
    safe = {"cost": 0}
    for key in ("prompt_tokens", "completion_tokens", "total_tokens"):
        if key in usage:
            if type(usage[key]) is not int or not 0 <= usage[key] <= 10**7:
                raise ValueError("Invalid usage")
            safe[key] = usage[key]
    return {"model": model, "content": content, "ranked": ranked, "usage": safe}


def run_tick(session, ledger, wallet, markets, favorites, *, request_id, model,
             transport=None, scheduled=False, clock=time.time, provider=None):
    """All caller data comes from an isolated simulation. The AI can rank only."""
    session.check()
    if provider is None:
        if model != FIXTURE_MODEL or not isinstance(transport, httpx.MockTransport):
            raise ValueError("Use a fixture or an explicit free provider")
    elif (not isinstance(provider, FreeProvider) or model != provider.model
          or transport is not None or scheduled):
        raise ValueError("Only manual requests to the approved model are enabled")
    if not isinstance(request_id, UUID) or type(scheduled) is not bool:
        raise ValueError("Invalid simulation job")
    markets, favorites = tuple(markets), tuple(favorites)
    plans = plan_paper(wallet, markets, favorites=favorites, now=int(clock()))
    quotes = [{"symbol": p.symbol, "bid": format(p.bid, "f"), "ask": format(p.ask, "f")}
              for p in plans if p.eligible]
    if not quotes:
        return {"status": "no_eligible_pair", "plans": plans, "ranked": []}
    body = payload(model, quotes)
    snapshot = sorted((p.symbol, p.quoted_at, p.bid.as_integer_ratio(), p.ask.as_integer_ratio())
                      for p in plans if p.eligible)
    digest = sha256(json.dumps(snapshot).encode()).hexdigest()
    key = ledger._reserve(str(session.owner), str(session.actor), str(request_id), body, scheduled, digest)
    start = time.monotonic()
    status, result, pause_until = "unknown", None, None
    deadline = start + 45
    try:
        session.check()
        client = provider.client() if provider else httpx.Client(
            base_url="https://fixture.invalid/api/v1/", transport=transport, trust_env=False,
            follow_redirects=False)
        with client:
            if provider:
                provider.verify(client, body, deadline)
                session.check()
                now = int(clock())
                if any(not 0 <= now - p.quoted_at <= 120 for p in plans if p.eligible):
                    raise ValueError("Quote expired during preflight")
            if time.monotonic() > deadline:
                raise httpx.ReadTimeout("Research deadline reached")
            with client.stream("POST", "chat/completions",
                               json=body) as response:
                if provider and response.status_code in (402, 429):
                    raise ProviderPause(response)
                if response.status_code == 200:
                    result = _validated(read_json(response, deadline=deadline), model, {q["symbol"] for q in quotes})
                    status = "success"
                else:
                    status = {402: "credits", 429: "rate_limited"}.get(response.status_code, "unavailable")
        session.check()
    except ProviderPause as pause:
        status, pause_until = pause.status, pause.until
    except PermissionError:
        status, result = "revoked", None
        raise
    except httpx.TimeoutException:
        status = "timeout"
    except httpx.HTTPError:
        status = "unavailable"
    except (InvalidOperation, ValueError, KeyError, TypeError, IndexError, AttributeError, RecursionError):
        status = "invalid"
    finally:
        if status != "success":
            result = None
        ledger._finish(key, status, int((time.monotonic() - start) * 1000), result, pause_until)
    session.check()
    if result is None:
        return {"status": status, "plans": (), "ranked": []}
    current = plan_paper(wallet, markets, favorites=favorites, now=int(clock()))
    eligible = {p.symbol for p in current if p.eligible}
    ranked = [s for s in result["ranked"] if s in eligible]
    if not ranked:
        return {"status": "abstain", "plans": (), "ranked": []}
    return {"status": "review", "plans": tuple(p for p in current if p.symbol in ranked),
            "ranked": ranked}


def fixture(now):
    wallet = PaperWallet(100, 20, 10, 50)
    markets = [
        PaperMarket(symbol, now, bid, ask, 10000, "0.01", "0.1", "0.1", 1,
                    "0.01", 50, holdings, locked, 2)
        for symbol, bid, ask, holdings, locked in [
            ("BTCUSD", "10", "10.10", 3, "1.2"), ("ETHUSD", "5", "5.20", 0, 0)]]
    return wallet, markets


def demo():
    model = FIXTURE_MODEL
    session = Session(uuid4(), uuid4(), lambda owner, actor: True)
    def reply(request):
        return httpx.Response(200, json={"model": model, "usage": {"cost": 0},
            "choices": [{"finish_reason": "stop", "message": {"role": "assistant",
                "content": '{"ranked":["BTCUSD","ETHUSD"]}'}}]})
    with tempfile.TemporaryDirectory() as folder:
        ledger = AuditLedger(Path(folder) / "demo.sqlite")
        ledger.prepare()
        report = run_tick(session, ledger, *fixture(int(time.time())), ["ETHUSD"],
                          request_id=uuid4(), model=model, transport=httpx.MockTransport(reply))
        print("SIMULATION | invented prices and model reply | independent alternatives | no orders")
        for plan in report["plans"]:
            print(plan.symbol, "USD available", plan.spendable, "bid", plan.bid_units, "@", plan.bid,
                  "ask", plan.ask_units, "@", plan.ask, plan.ask_skip or "")
        print("Fixture ranking", report["ranked"], "recorded attempts", len(history(session, ledger)))


if __name__ == "__main__":
    demo()
