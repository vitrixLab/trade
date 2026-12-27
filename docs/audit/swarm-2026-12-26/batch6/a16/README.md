# A16 · Independent regression checks

**Batch 6 · 27 December 2026 UTC · Draft · OpenAI Codex, GPT-6**

The workspace API lost UTC offsets, SQLite initialization left a missing unique index unrepaired and the migration discarded conflicting request records. A detached rollback also blocked the next documented Git update. These four results came from new fixtures. Keep the three A04 P1 findings and the A06 rollback gap open for review.

[Evidence register](evidence.csv) contains 14 cases. Twelve used new fixtures or handler reconstructions, including one also checked with the A11 script. One compares Git trees and reruns repository tests. One relies on the A11 script alone. No cases received human acceptance. These are test cases, with repeated source references where several tests address one requirement.

- **Revisions.** Product [QA v2 6308ab21a3982bd859aa91b75ea820c349a5f285](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285), branch `qa/fe-localhost-eye-test-v2`. Local [PR #136 checkout a0b0e0d3e04f76ac087cd5fd41772d8051531de0](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0), branch `docs/135-aap-repository-traceability`. Git showed no differences in backend, frontend, examples, schemas, README or the tested research, frontend and PythonAnywhere documentation. The initial tracked tree was clean. At the final comparison, two unrelated audit checker files had changed in the shared workspace. The tested paths still matched QA. The comparison revision for A14 is [#48 at 9483c3a7e2a12af7eaea1d55efd4549706692153](https://github.com/vitrixLab/trade/commit/9483c3a7e2a12af7eaea1d55efd4549706692153).
- **Scope.** The [captured inventory](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-2026-12-26/batch1/occurrences.csv) supplied 20 checklist aliases. Two IDs from the local working register `sources.csv` refer to #129 and #134 prose in the [captured source index](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-2026-12-26/batch1/source-index.csv). [#132](https://github.com/vitrixLab/trade/issues/132) and [#133](https://github.com/vitrixLab/trade/pull/133) lines 12, 13, 15, 17 and 18 represent five shared recovery tasks. TR-04 is a separate coordination task. Blank canonical IDs await reconciliation. On A16-08 and A16-10, TR-04 supplies routing context for additional tests. Neither is presented as a historical #134 acceptance criterion.
- **Environment.** Windows, Git 2.51.0.windows.2, Python 3.12.5, SQLite 3.45.3, SQLAlchemy 2.0.58, FastAPI 0.165.0, HTTPX 0.29.0, jsonschema 4.25.1, Node 22.23.4, TypeScript 5.9.3, React 19.3.1 and Sharp 0.35.6. Installed dependencies were reused. Starlette warned about HTTPX TestClient deprecation. HTTPX differed from [the backend pin](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/requirements.txt).
- **Boundaries.** No GitHub refresh, production database, real credential, network service, paid call, order or deployment. Fixtures were disposable. Only the temporary repositories received Git writes. No browser rendering, cross-worker test, staging restore, release verification or complete CI run. Times in the CSV identify the UTC run or replay observation, distinct from synthetic fixture times.

## Workspace

**A16-01 · A04 UTC · TRADE-132-T002.** Seed one workspace with separate analyst and reviewer sessions. Use FastAPI TestClient with the configured local Origin, real workspace membership checks and file-backed SQLite. Create evidence with `2026-12-18T23:30:00.123456-05:45`. Hold the application clock at successive seconds on 20 December. Dispose the connection pool between attempts and use the same idempotency key for each retry. Read the plan and queue before and after the rejection. [The UTC helper](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/workspace_plans.py#L201-L207) describes the expected offset restoration.

| Response | First result | Retry or read |
|---|---|---|
| Submission | 201, `02:03:05.567890Z` | 200, `02:03:05.567890` |
| Decision | 200, `02:03:06.567890Z` | 200, `02:03:06.567890` |
| Evidence creation | 201, `02:03:04.567890Z` | Detail and both queues omitted the offset |
| Observation | `2026-12-19T05:15:00.123456Z` | UTC preserved everywhere checked |

One plan and one decision remained. Detail and both queues dropped the submission offset. The decision in detail retained Z and in the decided queue retained +00:00. Both indicate UTC. Compare [retry](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/workspace_plans.py#L624-L640), [detail](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/workspace_plans.py#L726-L766) and [decision retry](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/workspace_plans.py#L832-L842).

**A16-11 · A12-G2 · [#129](https://github.com/vitrixLab/trade/issues/129).** With the real clock restored, approve an ETHUSD paper buy for two units at an illustrative USD 10. A normal plan titled `Paper BTCUSD unrelated memo` preserved the approved preview. A second normal plan titled `Paper ETHUSD unrelated memo` changed it to empty. Both ordinary submissions returned 201. Confirmation of the original exercise returned 409 with zero paper events. [Selection](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/paper_scenarios.py#L93-L106) limits results before checking the typed payload. This is an availability issue. Confirm the intended supersession rule under [EP-02](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/evidence-paper-trading.md#L8-L12).

## Storage

**A16-02 · A04-DB1 · [#102 L14](https://github.com/vitrixLab/trade/issues/102).** Initialize a clean SQLite file. Two distinct invitation IDs sharing one token yielded one row and a uniqueness error. Drop only `ix_workspace_invitations_token` in the disposable file, preserving the primary key, columns and remaining indexes. Call `initialize_storage` twice with reconnects. Each run left the index absent and allowed two rows with a new common token. Foreign keys were on and quick_check returned ok. [The schema](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/db/plans.py#L32-L44) requires uniqueness. [The rebuild decision](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/pa_site.py#L50-L65) does not compare unique indexes.

**A16-03 · A04-DB2 · same #102 source.** Replace only the temporary idempotency table with the same eight columns and no unique key. For each of three client keys, insert two records under the same actor, workspace and operation. Use 64 copies of each indicated character for the hash and distinguish results by hash. Insert the later timestamp first. [Deduplication](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/pa_site.py#L91-L95) retained a from a/b, b from b/a and c from c/c. Six rows became three. No other populated table except invitations could account for either conflict. Repeated initialization preserved that result and reinsertion failed on the restored composite key. This demonstrates synthetic migration behavior. Historical data loss remains unverified.

**A16-04 · A04 fixture · TRADE-132-T003.** Validate the [research example](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/examples/research-finding.sample.json#L7) with Draft 2020-12, local common-schema resolution and format checking. The only failure was `$.finding_type` at [the enum](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/schemas/research-finding.schema.json#L33-L35). Each of the five accepted values passed independently when substituted in memory. Choosing the intended classification remains an owner decision.

## Rollback

**A16-05 · A06 · TRADE-132-T005.** Reconstructed the Git portion of the [second-server runbook](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/pythonanywhere/openrouter-ai-backend.md#L238-L285) using a local bare origin and a separate sparse site repository. Let A be [the first parent](https://github.com/vitrixLab/trade/commit/7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0) and B be QA v2 above.

1. Initialize both temporary repositories with branch `qa/fe-localhost-eye-test-v2`. Set their object alternates to the source object store, allow only the file protocol and disable hooks. Materialize just the runbook in the site repository. Point the bare branch to A, fetch the explicit branch refspec and switch to the tracking branch. Verify clean status.
2. Advance the bare branch from A to B. Check the exact local origin, clean status, fetched tip B and ancestry of HEAD and [the required AI merge](https://github.com/vitrixLab/trade/commit/e1cc9e91774120c138e28d0e14d0186761bbf857). Back up a separate SQLite table containing 16 with the connection backup API. The backup passed quick_check.
3. Fast-forward the site to B, insert 42 into SQLite, switch to detached A and restore the backup. HEAD was A and only row 16 remained. Repeat the same Git guards. They passed. The current branch name was empty and the local reviewed branch still pointed to B.
4. Run the documented `git switch --no-track -c "$reviewed_branch" "$approved_sha"`. Exit 128 reported the branch already exists, leaving HEAD at A. As a fixture control only, switching to the existing branch reached B with clean status.

The local origin substituted for GitHub. Account, domain, dependencies, web worker, migration compatibility, primary continuity and hosted rollback still require operator evidence under [#112](https://github.com/vitrixLab/trade/issues/112). The control does not establish a safe remediation for divergent or untrusted refs.

## Simulation

**A16-06 · A10-TIME · TRADE-132-T007.** Load the [signal](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/examples/usgold-entry.sample.json) and [scenario](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/examples/usgold-paper.sample.json) with decimal parsing. Call [evaluate](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/gold_paper.py#L28-L59) with decision `2026-12-04T01:02:00.123456Z`. For each row, move only the named times forward from the decision. Keep other quote times equal to the decision. Preserve other signal fields.

| Time moved | Equal | +100 ns | +900 ns | +1 µs |
|---|---|---|---|---|
| Observation and receipt | Accepted | Accepted | Accepted | Rejected |
| Receipt only | Accepted | Accepted | Accepted | Rejected |
| Observation only | Accepted | Accepted | Accepted | Rejected |
| Signal issue | Accepted | Accepted | Accepted | Rejected |
| Expiry | Rejected | Rejected | Rejected | Accepted |

The first four rows admit invalid orderings at seven fractional digits. The expiry row is an exclusive-boundary control. [The shared parser](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/precise_time.py#L7-L12) rejected both extra nonzero digits while the simulator truncated them.

**A16-07 · A10-MODEL · [#44 L97](https://github.com/vitrixLab/trade/issues/44).** On a synthetic USD 12,345 sale, call [compute_costs](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/strategies/cost_model.py#L72-L126) with cents enabled. The default spread and slippage returned 617 + 247 = 864 cents. Replacing only the spread with −5 bps returned −617 + 247 = −370 cents. The policy for rebates and any external route for custom values remain unverified.

**A16-08 · A11-RACE.** Run [run_mock_trade](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/ai_research.py#L141-L207) directly in two threads with separate sessions, one synthetic subject and no refresh. Replace `openrouter.complete_chat` with a local function returning valid, distinctly titled memos. Hold the first call on an event, let the second finish and release the first. Both responses were uncached. Two identical prompt/subject combinations produced two distinct IDs under one conversation key. Reconnect and rerun. The saved first caller's result, which completed last, returned with no new call. Explicit refresh added one call. This checks the endpoint and persistence. The mock stopped before transport and billing.

**A16-12 · A12-Q1 · [#2 L136](https://github.com/vitrixLab/trade/issues/2).** Mock `urlopen` to return the same XAUUSD quote at 1300 and `2025-05-06T07:08:09.123456Z`. Keep the provider fixed. Collect twice from the fake path `/one`, then once from `/two`. After each call capture a replay decision and compare [ordinary history](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/market_data.py#L146-L154) with [captured history](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/market_data.py#L300-L323). Both agreed twice. At `2026-12-27T16:48:54.947394Z` both showed that retrieval time, with `/one` in ordinary history and `/two` in replay.

## Switch

**A16-09 · A11-SWITCH · [#134](https://github.com/vitrixLab/trade/pull/134) via TR-04.** Separately from the A11 script, transpile [MarketAnalysis](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/market-analysis.tsx#L17-L54) as CommonJS with React JSX. Use the installed JSX runtime, stub state setters, an in-memory tab store, accepted confirmations and promise-controlled fetch. Invoke the actual button handlers on new instances to model [pair remounting](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/paper-research.tsx#L74-L89). Begin ETHUSD request X, open XAUUSD Saved runs, return to ETHUSD and begin Y. No POST came from switching or opening history.

| Intent | Complete X then Y | Complete Y then X |
|---|---|---|
| Run or reuse in an empty tab | [X] then [Y] | [Y] then [X] |
| Generate fresh with saved S | [X,S] then [Y,S] | [Y,S] then [X,S] |

Each trial had two confirmations and two POSTs. Another warm reuse added zero. The latter case isolates lost history even when two generations are intentional. The [pilot](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/paper-pilot.md#L41-L50) describes tab-local reuse. Joining pending requests is a proposed criterion. No actual charge or browser navigation was measured.

## Replay

**A16-10 · A11-BFF.** From the audit working tree containing the local Batch 4 scripts, point `NODE_PATH` at the installed frontend packages. Run `node docs/audit/swarm-2026-12-26/batch4/a11/bff_probe.cjs "$QA"` with the product root as QA. The probe was a local addition after the pinned documentation revision. Its SHA-256 was `d012b0013d15218d5fb88a67afbc5ac00f08ae66f06d3fa8c9158877198d4030`. The script passed its reproduction assertions, including the SOLUSD → BTCUSD → SOLUSD case with B finishing before A. It also returned 200 for an incomplete [market memo](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/api/pair-analysis/route.ts#L12-L46) and 200 for [simulation](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/api/paper-trades/route.ts#L10-L38) GET and POST with an empty upstream object. Wrong-instrument and empty market objects returned 502. These malformed-response observations rely on that script alone.

## Specialists

**A16-13 · A14-D, A14-R, A14-O · TRADE-132-T008.** Compare paths from `git ls-tree -r --name-only` at QA and #48. Resolve relative Markdown targets in the root README, specialist handoff and pilot, stripping anchors and decoding paths. Missing at QA were the manifest guide linked at [README L31](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/README.md#L31), test_access.py and architecture.md at [handoff L26](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/research/ai-quant-specialists/agent1-handoff.md#L26), and architecture.md plus two references to evidence.md in [the pilot](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/research/ai-quant-specialists/pilot.md#L3-L33). No missing targets in these files at #48.

Copy each revision's tracked specialist Python, CSV and JSON files via `git show` into separate temporary trees with the same paths. Run these commands there.

```sh
python -I -B -m unittest discover -s docs/research/ai-quant-specialists -v
python -I -B docs/research/ai-quant-specialists/verify_pilot.py
```

Discovery at QA exited 5 with zero tests. [#48](https://github.com/vitrixLab/trade/blob/9483c3a7e2a12af7eaea1d55efd4549706692153/docs/research/ai-quant-specialists/test_access.py) passed seven. Both pilot verifiers exited 0 with 195 matched views, one duplicate credit and GAME06 PAUSE. The QA fixture uses USD and the historical fixture uses PHP.

## News

**A16-14 · A14-N, A14-L · [#94 L4 and L7](https://github.com/vitrixLab/trade/issues/94).** Independently tested one mocked publisher. Run the transpiled [news handler](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/api/news/route.ts#L11-L22) and [image handler](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/api/news-photo/%5Bsource%5D/%5Bid%5D/%5Bfile%5D/route.ts#L13-L50) with a temporary synthetic key and fully replaced fetch. Return eight 503s and a BBC Business RSS feed with two distinct links, author and media credit, one image on the configured BBC host and one on a disallowed host. Supply a generated 400×300 solid PNG locally. Only the allowed host yielded a photo path. Requesting preview.jpg returned HTTP 200, 160×90 JPEG and private max-age 900. Both stories retained publisher names, neither retained the provided author or media credit. Reconcile the [placeholder instruction](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/finance-reading-pilot.md#L13-L18) with the [image delivery guidance](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/image-delivery.md#L5-L21). Permissions and applicable attribution rules require a publisher-specific decision.


<details>
<summary>Runnable local Python fixtures for storage, workspace and simulation</summary>

Save the block as `a16.py` in an empty writable directory outside the product tree. Set `QA` to the absolute pinned product root, use a Python environment with the packages listed above and run each command separately in that directory. The fixtures clear inherited configuration in their child process, create a new SQLite file and use only synthetic inputs. The connection guard permits the Windows loopback wakeup socket. Compare printed results with the cases above. A zero exit means the probe ran. All three examples were extracted and rerun from this draft on 27 December 2026 at 16:54 UTC. The listed observations repeated.

```sh
python -B a16.py storage
python -B a16.py workspace
python -B a16.py simulation
```

```python
import os,sys,sqlite3,json,tempfile,contextlib
from pathlib import Path
from datetime import datetime,timezone
print(datetime.now(timezone.utc).isoformat())
qa=Path(os.environ["QA"]).resolve(strict=True)
sys.path.insert(0,str(qa/"backend"))
mode=sys.argv[1]
sandbox=Path.cwd()
def deny(event,args):
    if event in {'socket.getaddrinfo','socket.connect'}:
        addr=args[1] if event=='socket.connect' else None
        if isinstance(addr,tuple) and addr[0] in ('127.0.0.1','::1'): return
        raise RuntimeError('network forbidden')
sys.addaudithook(deny)
for k in list(os.environ):
    if k.upper() not in {'PATH','SYSTEMROOT','WINDIR','COMSPEC','TEMP','TMP','PYTHONPATH','PYTHONDONTWRITEBYTECODE','PATHEXT','PROCESSOR_ARCHITECTURE'}: del os.environ[k]
with tempfile.TemporaryDirectory(dir=sandbox) as tmp,contextlib.chdir(tmp):
    os.environ.update(DATABASE_URL='sqlite:///'+Path(tmp,'isolated.db').as_posix(),ENVIRONMENT='development',SECRET_KEY='test-only-synthetic')
    from app.db.session import engine
    from pa_site import initialize_storage
    import sqlalchemy,fastapi,httpx
    print(sqlite3.sqlite_version,fastapi.__version__,sqlalchemy.__version__,httpx.__version__)
    initialize_storage(engine)
    try:
        if mode=='storage':
            from jsonschema import Draft202012Validator,FormatChecker
            from referencing import Registry,Resource
            from importlib.metadata import version
            print('jsonschema',version('jsonschema'))
            def load(f): return json.loads((qa/f).read_text(encoding='utf8'))
            example=load('examples/research-finding.sample.json')
            schema=load('schemas/research-finding.schema.json')
            common=load('schemas/common.schema.json')
            reg=Registry().with_resource(common['$id'],Resource.from_contents(common))
            v=Draft202012Validator(schema,registry=reg,format_checker=FormatChecker())
            for typ in [example['finding_type']]+schema['properties']['finding_type']['enum']:
                print(typ,[(e.json_path,e.validator) for e in v.iter_errors(example|{'finding_type':typ})])
            def inserts(conn,prefix):
                execute=conn.exec_driver_sql
                for n in [1,2]:
                    try: execute("INSERT INTO workspace_invitations(invitation_id,workspace_id,invited_email,role,token,expires,created_by) VALUES(?, 'w', 's@example.test', 'viewer', ?, 2000000000, 's')",(prefix+str(n),prefix))
                    except sqlalchemy.exc.IntegrityError as err: print('duplicate rejected',str(err.orig))
                print(prefix,execute("SELECT count(*) FROM workspace_invitations WHERE token=?",(prefix,)).scalar())
            with engine.begin() as db:
                x=db.exec_driver_sql
                print('initial indexes',x('pragma index_list(workspace_invitations)').all())
                inserts(db,'fresh')
                x('DROP INDEX ix_workspace_invitations_token')
                x('''CREATE TABLE staging (workspace_id TEXT NOT NULL,actor_id TEXT NOT NULL,operation TEXT NOT NULL,client_key TEXT NOT NULL, request_hash TEXT NOT NULL,target_plan_id TEXT,result_ref TEXT,created_at DATETIME)''')
                x('DROP TABLE idempotency_keys')
                x('ALTER TABLE staging RENAME TO idempotency_keys')
                for group,H in [('fwd','ab'),('rev','ba'),('equal','cc')]:
                    for i,h in enumerate(H):
                        x("INSERT INTO idempotency_keys(workspace_id,actor_id,operation,client_key,request_hash,result_ref,created_at) VALUES ('w','s','submit_plan',?,?,?,?)",(group,h*64,'result-'+h,'2026-12-10 12:00:0'+str(2-i)))
                print('before',x("SELECT client_key, substr(request_hash,1,1),result_ref,created_at FROM idempotency_keys").all())
            for i in range(2):
                engine.dispose()
                initialize_storage(engine)
                with engine.begin() as db:
                    x=db.exec_driver_sql
                    print('after',i+1,'FK',x('pragma foreign_keys').scalar(), 'quick_check',x('pragma quick_check').scalar())
                    print('indexes',x('pragma index_list(workspace_invitations)').all())
                    inserts(db,'after'+str(i+1))
                    print('after',x("SELECT client_key, substr(request_hash,1,1),result_ref,created_at FROM idempotency_keys").all())
                    print('other copies of discarded records',[(name,n) for name, in x("select name from sqlite_master where type='table' and name!='idempotency_keys'") if (n:=x('select count(*) from "'+name+'"').scalar())])
                    try: x("insert into idempotency_keys select * from idempotency_keys where client_key='fwd'")
                    except sqlalchemy.exc.IntegrityError as e: print('key reinsert',str(e.orig))
        elif mode=='workspace':
            from app.api.v1.endpoints.account import SESSION,digest
            from app.api.v1.endpoints import workspace_plans as W
            from app.db.accounts import users,workspaces,members,sessions
            from fastapi.testclient import TestClient
            from app.main import app
            from unittest.mock import patch
            from datetime import timedelta
            import time
            with engine.begin() as db:
                db.execute(workspaces.insert(),{'workspace_id':'a16','name':'Test'})
                for role in ('analyst','reviewer'):
                    db.execute(users.insert(),{'user_id':role,'google_subject':'test-'+role,'email':role+'@example.test'})
                    db.execute(members.insert(),{'workspace_id':'a16','user_id':role,'role':role,'status':'active'})
                    db.execute(sessions.insert(),{'digest':digest('synthetic-'+role),'user_id':role,'expires':int(time.time())+3600})
            root='/api/v1/workspaces/a16'
            def person(role):
                return TestClient(app,base_url='http://localhost',cookies={SESSION:'synthetic-'+role},headers={'Origin':'http://localhost:3000'})
            def post(c,s,b,k=None):
                r=c.post(root+s,json=b,headers={'Idempotency-Key':k} if k else {})
                print('POST',s[:9],r.status_code,end=' ')
                if r.status_code not in (200,201): print(r.text)
                else: print({k:v for k,v in r.json().items() if k.endswith('_at')})
                return r.json()
            def inspect(data):
                ed=data['evidence_editions'][0]
                print('read',data['status'],data['submitted_at'],ed['created_at'],ed['observed_at'],data['decision']['decided_at'] if data['decision'] else None)
            a,r=person('analyst'),person('reviewer')
            event=datetime(2026,12,20,2,3,4,567890,tzinfo=timezone.utc)
            with patch.object(W,'_now',side_effect=[event+timedelta(seconds=s) for s in [0,1,2,3]]):
                e=post(a,'/evidence',dict(source='manual',observed_at='2026-12-18T23:30:00.123456-05:45'))
                body=dict(summary='Audit specimen',evidence_edition_ids=[e['edition_id']])
                p=post(a,'/plans',body,'same-submit')
                pid=p['plan_id']
                engine.dispose()
                assert post(a,'/plans',body,'same-submit')['plan_id']==pid
                path='/plans/'+pid
                inspect(a.get(root+path).json())
                inspect(a.get(root+'/plans?status=pending').json()['plans'][0])
                for _ in range(2):
                    engine.dispose()
                    assert post(r,path+'/decisions',dict(outcome='rejected',reason='test only'),'same-decision')['plan_id']==pid
                engine.dispose()
                inspect(a.get(root+path).json())
                inspect(a.get(root+'/plans?status=decided').json()['plans'][0])
            with engine.connect() as db:
                print('plans/decisions',db.exec_driver_sql('select (select count(*) from transaction_plans),(select count(*) from plan_decisions)').one())
            paper='/paper/ETHUSD'
            x=post(a,paper,dict(action='buy',quantity='2',price='10',analysis='No execution, synthetic.'))
            post(r,'/plans/'+x['plan_id']+'/decisions',dict(outcome='approved',reason='simulation'))
            print('preview',a.get(root+paper).json()['status'])
            for summary in ['Paper BTCUSD unrelated memo','Paper ETHUSD unrelated memo']:
                post(a,'/plans',body|dict(summary=summary))
                print('preview after',summary,a.get(root+paper).json()['status'])
            post(a,paper+'/confirm',{'plan_id':x['plan_id']})
            with engine.connect() as db:
                print('paper audits',db.exec_driver_sql("select count(*) from audit_events where action like 'paper.%'").scalar())
            a.close()
            r.close()
        elif mode=='simulation':
            from app import gold_paper as gp,market_data as md
            from app.precise_time import parse_instant
            from app.strategies.cost_model import DEFAULT_COST_MODEL
            from decimal import Decimal
            from dataclasses import replace
            from unittest.mock import patch
            from app.api.v1.endpoints import ai_research as ai
            from app.ai.openrouter import Completion
            from app.db.session import SessionLocal
            from concurrent.futures import ThreadPoolExecutor
            from threading import Event
            from io import BytesIO
            def scenario(which):
                return json.loads((qa/'examples'/('usgold-'+which+'.sample.json')).read_text(),parse_float=Decimal)
            s=scenario('entry')
            d=scenario('paper')
            t='2026-12-04T01:02:00.123456'
            for fraction in ['', '1','9','us']:
                late=t[:-1]+'7Z' if fraction=='us' else t+fraction+'Z'
                now=t+'Z'
                for role,signal,obs,rcv in [('both',s,late,late),('receipt',s,now,late),('observation',s,late,now),('issue',s|{'timestamp':late},now,now),('expiry',s|{'expires_at':late},now,now)]:
                    try: print('time',fraction,role,'accepted',gp.evaluate(signal,d|dict(decision_at=now,quote=d['quote']|dict(observed_at=obs,received_at=rcv)))['quantity_oz'])
                    except Exception as ex: print('time',fraction,role,'rejected',str(ex).splitlines()[0])
                try: print('shared',parse_instant(late))
                except ValueError as err: print('shared rejected',str(err))
            for bps in [5,-5]:
                print('spread',bps,replace(DEFAULT_COST_MODEL,spread_bps=bps).compute_costs(12345,False,include_cents=True)['amounts_cents'])
            def fake_data():
                return BytesIO(json.dumps({'symbol':'XAU','currency':'USD','price':1300,'updatedAt':'2025-05-06T07:08:09.123456Z'}).encode())
            path=Path(tmp)/'prices'
            with patch.object(md,'urlopen',side_effect=lambda *args,**kwargs:fake_data()):
                for version in ['one','one','two']:
                    endpoint='https://feed.invalid/'+version
                    with patch.dict(md.FEEDS,{'XAUUSD':('fixture','USD','spot',endpoint)}):
                        print('collect',version,md.collect(['XAUUSD'],path))
                        with contextlib.closing(md.connect(path)) as archive:
                            rec=md.capture_replay_decision(archive)
                            print('ordinary',md.history(archive,'XAUUSD',1))
                            print('captured',md.history_as_of(archive,'XAUUSD',1,datetime.fromisoformat(rec.decision_at),decision=rec))
            started=Event()
            release=Event()
            attempts=[]
            def complete(messages,*,subject):
                attempts.append((subject,json.dumps(messages,sort_keys=True)))
                n=len(attempts)
                if n==1:
                    started.set()
                    assert release.wait(timeout=10)
                out=dict(title='fixture-'+str(n),executive_summary='demo',bull_case='up',base_case='flat',bear_case='down',invalidation_conditions=['test'],confidence='low')
                return Completion(json.dumps(out),'fake-model')
            def run(**opts):
                with SessionLocal() as sess:
                    return ai.run_mock_trade(user={'sub':'person-A'},db=sess,**opts)
            with patch.object(ai.openrouter,'complete_chat',side_effect=complete), ThreadPoolExecutor(max_workers=2) as pool:
                one=pool.submit(run)
                assert started.wait(timeout=5)
                try:
                    two=pool.submit(run)
                    second=two.result(timeout=5)
                finally: release.set()
                first=one.result(timeout=5)
                print('cache flags',first['cached'],second['cached'],'calls',len(attempts),'same payload',attempts[0]==attempts[1],'different IDs',first['sample']['id']!=second['sample']['id'])
                engine.dispose()
                hit=run()
                print('warm',hit['cached'],hit['sample']['output']['title'],'calls',len(attempts))
                with engine.connect() as db:
                    print('rows, distinct ids, distinct keys',db.exec_driver_sql("select count(*),count(distinct record_id),count(distinct conversation_id) from research_records where kind='mock_trade'").one())
                print('refresh',run(refresh=True)['cached'],'calls',len(attempts))
        else:
            raise SystemExit("Use storage, workspace or simulation")
    finally:
        engine.dispose()
```

</details>

## Handoff

The captured assignee is vitrixLab. [#135](https://github.com/vitrixLab/trade/issues/135) should confirm accountable owners, backups and independent human reviewers. Proposed review on 28 December 2026 UTC. Prioritize the A04 P1 cases with the backend and data owners, the rollback path with the deployment operator, and duplicate generation with the frontend and AI owners. Route confirmed recovery gaps to [#132](https://github.com/vitrixLab/trade/issues/132) and [#133](https://github.com/vitrixLab/trade/pull/133) without expanding the release scope by inference. Other cases retain their domain references and proposed next actions in the CSV. The coordinator handles legacy review threads separately. No claim, checklist, issue or release decision changed.

All 44 distinct GitHub commit and file links in this report and CSV resolved against local Git objects, including the cited line ranges. Source and alias IDs matched the working and captured registers. GitHub references are P3. The local report and evidence register are working observations pending review. The actor independently reconstructed the listed cases after reading the prior findings. Human independence, acceptance and higher-level AAP assessment remain pending.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-B6-A16-20261227",
  "title": "Independent regression checks",
  "description": "Local reproduction of selected backend, migration, deployment, simulation, frontend and documentation findings.",
  "type": "report",
  "lifecycle_status": "DRAFT",
  "claim_status": "UNVERIFIED",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"
  },
  "revision": "6308ab21a3982bd859aa91b75ea820c349a5f285",
  "relationships": [
    {
      "type": "derives_from",
      "target_id": "QA-TRACE-SWARM-20261226"
    }
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-27T16:56:10Z"
}
```
