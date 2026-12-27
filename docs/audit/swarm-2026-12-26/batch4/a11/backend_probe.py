"""Read-only product audit. Run with -B in a dedicated process."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier
from unittest.mock import patch
import json, os, socket, sys, tempfile, unittest
from io import StringIO

HERE = Path(__file__).resolve().parent
BACKEND = Path(sys.argv[1]).resolve() / 'backend'
sandbox = tempfile.TemporaryDirectory()
os.chdir(sandbox.name)
os.environ.update(DATABASE_URL="sqlite:///unused.sqlite", AI_PROVIDER="openrouter", AI_MODEL="fixture/model",
                  OPENROUTER_BASE_URL="https://provider.invalid/api/v1", OPENROUTER_API_KEY="",
                  OPENROUTER_MAX_RETRIES="1", SECRET_KEY=os.urandom(32).hex(), DEBUG="false", ENVIRONMENT="development")

sys.path[:0] = [str(BACKEND / 'tests'), str(BACKEND)]
def reject(*args, **kwargs):
    raise AssertionError("No network allowed")
socket.create_connection = socket.socket.connect_ex = reject
connect = socket.socket.connect
def internal_only(self, addr):
    # CPython on Windows implements asyncio's wakeup socketpair via loopback.
    if addr[0] in {"127.0.0.1","::1"} and sys._getframe(1).f_code.co_filename == socket.__file__:
        return connect(self, addr)
    reject()
socket.socket.connect = internal_only

import httpx, fastapi, sqlalchemy
import test_ai_research as suite
from app.ai import openrouter as provider
from app.core.config import settings
from fastapi.testclient import TestClient

print("Python",sys.version.split()[0], "httpx",httpx.__version__,"FastAPI",fastapi.__version__,"SQLAlchemy",sqlalchemy.__version__)
log = StringIO()
baseline = unittest.TextTestRunner(stream=log, verbosity=2).run(unittest.defaultTestLoader.loadTestsFromModule(suite))
if not baseline.wasSuccessful():
    print(log.getvalue())
    raise SystemExit(1)
print("test_ai_research",baseline.testsRun, "passed", len(baseline.skipped), "skipped")
for line in log.getvalue().splitlines():
    if line.endswith("... ok"): print(" ",line.split()[0])

# Use the product's SQLite fixture, two ASGI clients with independent sessions,
# and the real OpenRouter client with an in-process httpx transport.
test = suite.AIResearchEndpointTests()
test.setUp()
path = "/api/v1/ai/mock-trades"
calls, wait, mode, delays = [], None, 200, []
memo = dict(title="Synthetic memo", executive_summary="Sample", bull_case="Reclaim",
            base_case="Range", bear_case="Breakdown", invalidation_conditions=["Lost support"], confidence="low")
def upstream(request):
    assert request.url.host == "provider.invalid"
    calls.append(json.loads(request.content))
    if wait: wait.wait(8)
    if mode == "timeout": raise httpx.ReadTimeout("fixture_failure",request=request)
    if mode == "bad_json": return httpx.Response(200,text="fixture_failure")
    if mode == "invalid_memo": return httpx.Response(200,json={"choices":[{"message":{"content":"{}"}}]})
    if mode != 200: return httpx.Response(mode,json={"error":"fixture_failure"})
    return httpx.Response(200,json={"choices":[{"message":{"content":json.dumps(memo)}}],
        "model":"fixture/model","usage":{"total_tokens":7,"secret":"fixture_failure"}})

try:
    first = test._client()
    second = TestClient(suite.app)
    test.addCleanup(second.close)
    typ = provider.OpenRouterClient
    def client(**kw):
        return typ(**kw, transport=httpx.MockTransport(upstream), sleep=delays.append)
    with patch.object(settings,"OPENROUTER_API_KEY","fixture-only"), patch.object(provider,"OpenRouterClient",client):
        for trial in range(3):
            settings.AI_MODEL = "fixture/trial-" + str(trial)
            assert first.post(path+"?cache_only=true").status_code == 404
            wait = Barrier(2)
            start = len(calls)
            with ThreadPoolExecutor(2) as pool:
                results = list(pool.map(lambda c:c.post(path),[first,second]))
            wait = None
            assert [r.status_code for r in results] == [200,200]
            ids = {r.json()["sample"]["id"] for r in results}
            history = first.get(path).json()["samples"]
            subjects = {r["submitted_by"] for r in test._records("mock_trade")}
            assert len(ids)==2 and all(not r.json()["cached"] for r in results)
            assert len(calls)-start==2 and calls[start]==calls[start+1] and subjects=={"researcher-1"}
            assert ids <= {s["id"] for s in history}
            assert len({r["conversation_id"] for r in test._records("mock_trade") if r["record_id"] in ids}) == 1
            test.engine.dispose()
            latest = first.post(path).json()
            assert latest["cached"] and latest["sample"] == history[0] and len(calls)==start+2
            print(f"cold race {trial+1}: 2 same-subject same-key POSTs, 2 identical mock requests, 2 uncached 200s, 2 saved IDs, total history {len(history)}, warm replay +0")
        fresh = first.post(path+"?refresh=true").json()
        assert not fresh["cached"] and len(calls)==7 and "fixture_failure" not in str(fresh)
        assert fresh["sample"]["generation"]["usage"] == {"total_tokens":7}
        before = first.get(path).json()
        assert before["samples"][0] == fresh["sample"] and len(before["samples"]) == 7
        print("refresh: 1 new attempt, 7 persisted samples, filtered usage, cache newest first")
        for mode, code, expected in [(401,502,1),(402,502,1),(403,502,1),(429,503,2),(503,502,2),("timeout",504,2),("bad_json",502,1),("invalid_memo",502,1)]:
            provider._attempt_limit = provider.AttemptLimit()
            start = len(calls)
            r = first.post(path+"?refresh=true")
            assert r.status_code==code and len(calls)-start==expected
            assert "fixture_failure" not in r.text and "fixture-only" not in r.text
            assert first.get(path).json()==before and first.post(path).json()["sample"]==fresh["sample"]
            assert len(calls)==start+expected
            print(f"failed refresh {mode}: API {code}, mock attempts {expected}, unchanged history and replay, sanitized error")
        print("retry delays",delays)
        mode = 200
        provider._attempt_limit = provider.AttemptLimit()
        start = len(calls)
        inputs = dict(instrument_id="SOLUSD",market_context="fixture quote",research_question="What is the risk?")
        for c in (first,second):
            x = c.post("/api/v1/ai/research",json=inputs)
            assert x.status_code==200, x.text
        assert len(calls)==start+2 and len(test._records("memo"))==2 and first.get(path).json()==before
        print("market research: 2 identical sequential POSTs, 2 attempts, 2 memo rows, 0 new mock-trade history entries")
        marker = "Synthetic contact abc@example.invalid"
        memo = {"response":"Sample reply", "sources":[]}
        chat = first.post("/api/v1/ai/chat", json={"message":marker}).json()
        assert marker in str(calls[-1]["messages"])
        assert test._records("chat_turn")[0]["payload"]["message"] == marker
        follow = first.post("/api/v1/ai/chat", json={"message":"Follow up","conversation_id":chat["conversation_id"]})
        assert follow.status_code == 200 and marker in str(calls[-1]["messages"])
        print("synthetic contact marker included in chat prompt, retained verbatim in SQLite, included in same-subject follow-up prompt")
        limit = provider.AttemptLimit()
        for i in range(120):
            limit.reserve(str(i//10))
            if i==9:
                with test.assertRaises(provider.AIProviderError): limit.reserve("0")
        with test.assertRaises(provider.AIProviderError): limit.reserve("other")
        print("worker limiter rejected subject attempt 11 and worker attempt 121")
finally:
    test.doCleanups()

os.chdir(HERE)
sandbox.cleanup()
