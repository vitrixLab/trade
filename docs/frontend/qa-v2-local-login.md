# QA v2 local sign-in

The local integration combines navigation #126, charts #128 and the paper pilot #130. The optional launcher uses a disposable SQLite database. Restarting it starts a new test workspace. Use it only on an isolated development machine.

From the repository root, run `python frontend/e2e/serve_local_qa.py` with the backend dependencies installed. Use the frontend at `http://127.0.0.1:3000` with BACKEND_ORIGIN set to `http://127.0.0.1:18529` at build and runtime. Stop any existing test listener on that port before starting a second instance.

### Start the local frontend

From `frontend`, run `npm run qa:v2` to build and start the loopback site. After a successful QA build, use `npm run qa:v2:start` to restart it. Both steps load [the QA defaults](../../frontend/qa-v2.mjs). The launcher binds to 127.0.0.1 and uses port 3000 unless PORT is set. Keep credentials out of that file.

The QA launcher reads market observations from the separate collector at `http://127.0.0.1:18491`. Set `MARKET_BACKEND_ORIGIN` to use another market API. Verify `/api/market/collection` has observations for all 16 pairs. One-minute comparisons require two observations. Keep the [market and account services separate](../closed-beta.md) because the account fixture supplies only a synthetic gold quote.

Open [Research](http://127.0.0.1:3000/research) and follow Finance Research+ to Macroeconomics Research, Financial Articles and Global Markets. Run `npm run test:qa-v2` after building to verify navigation on port 13001. Ordinary startup keeps the [Finance Research+ pilot](finance-research-pilot.md) disabled unless explicitly enabled. Keep the QA commands local.

### Local account fixture

The launcher reads the workstation's private `%LOCALAPPDATA%\TradeAnalysis\QA-130\access.json`. It expects username admin, a nonempty password and a 43-character URL-safe invite. Keep these credentials outside the repository. The regular API does not read this file. The test account and CBT identity have separate workspaces.

## AAP 1.2.2 local verification

OpenAI Codex, GPT-6, Codex CLI 0.172.0. The isolated loopback test started the launcher on a free port, checked both methods and received HTTP 200 from both login requests. This covers the local fixture only. Human release review remains pending.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "EP-QA-129-LOGIN",
  "title": "Local QA login",
  "description": "Loopback test account and closed beta login smoke check.",
  "type": "verification_result",
  "lifecycle_status": "DRAFT",
  "claim_status": "VERIFIED",
  "revision": "19b6d2443808ca192a5075adc6036918b04bd201",
  "source": {"reference":"https://github.com/vitrixLab/trade/issues/129","authority":"ORIGINATING","persistence_class":"P3"},
  "relationships": [{"type":"references","target_id":"EP-QA-129"}],
  "evidence": [{
    "evidence_id":"EP-TEST-129-LOGIN",
    "reference":"https://github.com/vitrixLab/trade/blob/19b6d2443808ca192a5075adc6036918b04bd201/frontend/e2e/serve_local_qa.py",
    "artifact_ref":"EP-QA-129-LOGIN",
    "applicable_revision":"19b6d2443808ca192a5075adc6036918b04bd201",
    "method":"Loopback GET methods and POST test-admin and beta",
    "persistence_class":"P2",
    "verification_status":"VERIFIED"
  }],
  "conformance_level":"L1",
  "updated_at":"2026-12-25T04:49:07Z"
}
```
