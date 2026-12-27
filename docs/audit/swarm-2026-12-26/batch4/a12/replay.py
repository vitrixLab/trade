"""Run from any directory. Pass the pinned checkout path as the first argument."""
import io, json, os, secrets, socket, sys, tempfile, unittest
from contextlib import closing
from datetime import datetime, timezone, timedelta
from pathlib import Path
from unittest.mock import patch
from typing import get_args

root = Path(sys.argv[1]).resolve()
sys.path[:0] = [str(root / p) for p in ("backend/tests", "tests", "backend", ".")]
os.chdir(root)
os.environ.update(SECRET_KEY=secrets.token_hex(32), DEBUG="false", ENVIRONMENT="development",
                  PYTHONDONTWRITEBYTECODE="1", OPENROUTER_API_KEY="", GOOGLE_CLIENT_ID="",
                  BETA_INVITE_SHA256="")

connect = socket.socket.connect
def offline(*args, **kwargs):
    # Windows asyncio uses the standard library's socketpair for its wakeup pipe.
    if sys._getframe(1).f_code.co_name == "_fallback_socketpair" and args[1][0] in ("127.0.0.1","::1"):
        return connect(*args, **kwargs)
    raise AssertionError("Network access is disabled")

socket.socket.connect = socket.getaddrinfo = offline
with tempfile.TemporaryDirectory() as tmp:
    os.environ["DATABASE_URL"] = "sqlite:///" + Path(tmp, "app.db").as_posix()
    from test_workspace_plans import WorkspacePlansTests as W, members, workspaces, plan_decisions
    from app.db.plans import audit_events
    from app.db.session import engine
    from app.api.v1.endpoints import paper_scenarios as ep
    from backend.app import market_data as market
    from sqlalchemy import insert, update, select
    import sqlalchemy, fastapi, sqlite3
    print("Python", sys.version.split()[0], "SQLite", sqlite3.sqlite_version,
          "SQLAlchemy", sqlalchemy.__version__, "FastAPI", fastapi.__version__)
    names = ["test_gold_paper", "test_market_data",
             "test_workspace_plans.WorkspacePlansTests.test_paper_replay",
             "test_workspace_plans.WorkspacePlansTests.test_rejected_and_superseded_paper_plans_are_locked"]
    report = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromNames(names))
    assert report.wasSuccessful() and not report.skipped

    W.setUpClass()
    w = W()
    try:
        w.setUp()
        root_a = "/api/v1/workspaces/ws-alpha"
        path = root_a + "/paper/BTCUSD"
        role = members.c
        def change(**changes):
            with w.engine.begin() as db:
                db.execute(update(members).where(role.user_id == "user-owner",
                    role.workspace_id == "ws-alpha").values(**changes))
        def rows(table):
            with w.engine.begin() as db:
                return db.execute(select(table)).all()
        def events():
            return [e.action for e in rows(audit_events) if e.action.startswith("paper.")]
        with w.engine.begin() as db:
            db.execute(insert(workspaces).values(workspace_id="ws-beta", name="Beta"))
            for uid, group in [("user-owner", "viewer"), ("user-reviewer", "reviewer"), ("user-analyst","analyst")]:
                db.execute(insert(members).values(workspace_id="ws-beta",user_id=uid,role=group,status="active"))
        reviewer, analyst = w._as("user-reviewer"), w._as("user-analyst")
        terms = dict(price="100", quantity="2", action="bid", limit="100", analysis="Synthetic threshold")
        assert set(get_args(ep.Pair)) == set(market.FEEDS)
        for symbol in market.FEEDS:
            p = root_a + "/paper/" + symbol
            assert w._post(w.client, p, terms).status_code == 201
            assert w.client.get(p).json()["status"] == "pending"
        print("pending pairs", len(market.FEEDS))
        ticket = w.client.get(path).json()
        pid = ticket["plan_id"]
        body = {"plan_id":pid}
        plan = root_a + "/plans/" + pid
        decide = plan + "/decisions"
        decision = {"outcome":"approved", "reason":"Reviewed the fixture"}
        confirm = path + "/confirm"
        source = w.client.get(plan).json()["evidence_editions"][0]["source"]
        change(role="reviewer")
        denied = w._post(w.client, decide, decision)
        print("self review", denied.status_code, denied.json()["detail"], len(rows(plan_decisions)))
        assert denied.status_code == 403 and "own submission" in denied.json()["detail"] and not rows(plan_decisions)
        change(role="owner")
        beta = lambda url: url.replace("ws-alpha","ws-beta")
        checks = [w.client.get(beta(path)).status_code, reviewer.get(beta(plan)).status_code,
                  w._post(reviewer, beta(decide), decision).status_code,
                  w._post(w.client, root_a+"/plans", {"summary":"Other", "evidence_edition_ids":["ed-1"]}).status_code]
        assert checks == [403,404,404,201]
        eid = w.client.get(plan).json()["evidence_edition_ids"][0]
        cross = w._post(analyst, beta(root_a)+"/plans", {"summary":"Other","evidence_edition_ids":[eid]})
        print("beta viewer, read, decision, alpha control, beta edition", *checks, cross.status_code)
        assert cross.status_code in (404,422)
        assert w._post(reviewer, decide, decision).status_code == 200
        assert w._post(reviewer, decide, decision).status_code == 409
        assert len(rows(plan_decisions)) == 1 and not events()
        change(status="inactive")
        assert w._post(w.client, confirm, body).status_code == 404
        change(status="active")
        expiry = datetime.fromisoformat(ticket["expires"])
        with patch.object(ep, "_now", return_value=expiry):
            assert w._post(w.client, confirm, body).status_code == 409 and not events()
        with patch.object(ep, "_now", return_value=expiry-timedelta(microseconds=1)):
            result = w._post(w.client, confirm, body)
            assert result.status_code == 200 and result.json()["total"] == "200.20"
        print("approval checks",source,"revoked 404, expiry 409, minus 1us",result.status_code,result.json()["total"],events())
        assert events() == ["paper.v1.filled"]
        for price in ("9990.00999","9990.01"):
            res = w._post(w.client,path,dict(action="buy",quantity="1",price=price,analysis="Synthetic cap"))
            print("cap",price,res.status_code)
            assert res.status_code == (201 if price.endswith("999") else 422)
        latest = w.client.get(path).json()
        assert w._post(reviewer,root_a+"/plans/"+latest["plan_id"]+"/decisions",decision).status_code == 200
        before = w.client.get(path).json()
        plain = w._post(w.client,root_a+"/plans",{"summary":"Paper BTCUSD general research","evidence_edition_ids":["ed-1"]})
        after = w.client.get(path).json()
        retry = w._post(w.client,confirm,{"plan_id":latest["plan_id"]})
        print("ordinary plan overlay",before["status"],plain.status_code,after["status"],retry.status_code,events())
    finally:
        w.doCleanups()
        engine.dispose()

    folder = Path(tmp, "quotes")
    gold = {"symbol":"XAU","currency":"USD","price":2000,"updatedAt":"2025-01-02T14:00:00.123456+02:00"}
    def fetch(payload):
        with patch.object(market, "urlopen", side_effect=lambda *a, **k:io.BytesIO(json.dumps(payload).encode())):
            return market.collect(["XAUUSD"], folder)[0]["status"]
    assert fetch(gold) == "saved"
    with closing(market.connect(folder)) as db:
        with db:
            db.execute("UPDATE observations SET observed_at=?, source_id=?", ("2025-01-02T12:00:00.123Z",)*2)
    assert fetch(gold) == "unchanged"
    with closing(market.connect(folder)) as db:
        d = market.capture_replay_decision(db)
        records = market.history(db, "XAUUSD", 5)
        replay = market.history_as_of(db,"XAUUSD",5,datetime.fromisoformat(d.decision_at),decision=d)
        print("legacy ordinary and as-of",len(records),len(replay),records[0]["observedAt"])
        assert len(records)==len(replay)==1 and records[0]["observedAt"]==replay[0]["observedAt"]=="2025-01-02T12:00:00.123456Z"
    provider,unit,kind,url = market.FEEDS["XAUUSD"]
    with patch.dict(market.FEEDS,XAUUSD=("Replacement",unit,kind,"https://example.invalid/replacement")):
        assert fetch(dict(gold,currency="GBP"))=="error"
        saved = next(r for r in market.read_snapshot(folder)["series"] if r["symbol"]=="XAUUSD")
        print("provider failure",saved["provider"],saved["lastAttempt"]["status"],saved["observation"]["provider"])
        assert saved["observation"]["provider"] == provider and saved["observation"]["url"] == url
    with patch.dict(market.FEEDS,XAUUSD=(provider,unit,kind,"https://example.invalid/v2")):
        assert fetch(gold)=="unchanged"
        with closing(market.connect(folder)) as db:
            d = market.capture_replay_decision(db)
            history = market.history(db,"XAUUSD",1)[0]
            replay = market.history_as_of(db,"XAUUSD",1,datetime.fromisoformat(d.decision_at),decision=d)[0]
            print("same provider, changed endpoint",history["retrievedAt"]==replay["retrievedAt"],history["url"],replay["url"])
