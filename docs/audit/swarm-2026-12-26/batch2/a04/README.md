# A04 · Backend contracts and SQLite persistence

OpenAI Codex, GPT-6 · 2026-12-26 05:54 UTC · Batch 2 · Draft local evidence. [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) compared with [PR 136](https://github.com/vitrixLab/trade/pull/136) checkout `a0b0e0d3e04f76ac087cd5fd41772d8051531de0`. `git diff --name-only 6308ab21a3982bd859aa91b75ea820c349a5f285 HEAD -- backend examples schemas` returned no paths. All conclusions apply to QA `6308ab21a3982bd859aa91b75ea820c349a5f285`. No live data or deployment. GitHub references are P3, this local run awaits publication and independent reproduction.

Batch 1 source lines below are body lines from the refreshed occurrence register. The [#132](https://github.com/vitrixLab/trade/issues/132) and [#133](https://github.com/vitrixLab/trade/pull/133) pairs count once each. Source assignee vitrixLab, backup and independent reviewer unconfirmed. Route to [#135](https://github.com/vitrixLab/trade/issues/135) for owner confirmation and A16 reproduction at the next review, proposed 2026-12-27. No change to historical checkboxes.

## Findings and handoff

| Task and source occurrences | Expected and observed at QA | Disposition and action |
|---|---|---|
| TRADE-132-T002 · #132/#133 L12 `OBS-45139f12d9071f88` / `OBS-1e2b63cc7ec69e44`, [#47 L60](https://github.com/vitrixLab/trade/pull/47) `OBS-e3fa943b31ef78d3` | UTC should survive SQLite round trips. Submit 201 then 200 returned 05:54:25.792932Z then the same time without zone. Decision 200 then 200 similarly lost Z on 05:54:25.954937. Detail and decided queue lost offsets for submitted_at and evidence created_at. Both retained UTC for decided_at and observed_at, including 12:00+08:00 → 04:00Z. | **P1 partial.** Apply existing [UTC conversion](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/workspace_plans.py#L201-L207) at lines 552, 577, 636, 733, 752 and 838. Require explicit UTC and equal instants on creation, retry, queue and detail. Worker checks remain separate. |
| TRADE-132-T003 · #132/#133 L13 `OBS-55cd4b0d7707b49b` / `OBS-4b541f0f69a8b795`, [#2 L138](https://github.com/vitrixLab/trade/issues/2) `OBS-c54c7a3732e4469b` | All 10 schemas passed Draft 2020-12 meta-validation. Events, market bars and portfolio snapshot passed. [Research fixture](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/examples/research-finding.sample.json#L7) uses ANALYSIS outside [the enum](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/schemas/research-finding.schema.json#L33-L35). | **P2 partial.** Agree the intended classification, reconcile fixture and contract, require all four in CI. Cross-reference and broader semantic checks pending. |
| A04-DB1 · [#102 L14](https://github.com/vitrixLab/trade/issues/102) `OBS-eefb42f1ac86293c` | Upgrade should restore declared constraints. Synthetic same-column invitation table lacking constraints accepted two identical tokens after initialization, even with foreign keys on. [Detection](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/pa_site.py#L50-L65) skips unique indexes and primary keys. [Schema](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/db/plans.py#L32-L44) requires unique tokens. | **P1 partial.** Compare keys and index definitions with fresh schema, repair or fail atomically, verify duplicate rejection. Synthetic drift only. |
| A04-DB2 · same #102 L14, distinct reconciliation probe | Both conflicting legacy request hashes should remain explainable. [Deduplication](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/pa_site.py#L91-L95) kept hash-one only, no conflict record. | **P1 partial.** Quarantine conflicts or roll back with counts. Test divergent and identical duplicate keys separately. No historical loss confirmed. |
| A04-DB3 · #102 L7,13,21 `OBS-c7cfd64941f6747f`, `OBS-8f93ee80aaf9e81f`, `OBS-df4b3d6ffe22469d` | Checked L7 supported. [Dependencies](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/requirements.txt#L7-L8) declare Alembic and psycopg2. [Session](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/db/session.py#L12-L27) uses DATABASE_URL and 10 + 20 pool capacity. [Initializer](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/pa_site.py#L351-L419) uses SQLite PRAGMAs. | PostgreSQL readiness unverified. Require versioned staging migration, role, reconciliation, restore and CI evidence. No staging run. |

## Passing regression scope

29 passed, 0 failures, 0 errors, 0 skips in 11.873 seconds. Windows Python 3.12.5, SQLite 3.45.3, FastAPI 0.165.0, SQLAlchemy 2.0.58. Starlette TestClient deprecation warning. These test totals exclude the probes above.

- TRADE-132-T006, #132/#133 L16 `OBS-cf8eb006dc90992b` / `OBS-e34dbbb794d3e6c7`. Seven [workspace tests](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_workspace_plans.py#L496-L584) covered conflict, retry, foreign keys and pagination. Four [storage tests](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_deployment.py#L165-L431) covered legacy upgrade, two rollback cases, concurrent chat and plan durability after reconnect. Access matrix with A05 and deployment rollback with A06 remain separate.
- TRADE-132-T007, #132/#133 L17 `OBS-0e68937530212e19` / `OBS-9c283e6db554cda4`, [#44 L99](https://github.com/vitrixLab/trade/issues/44) `OBS-01598bf563d2a8c5`, [#60 L275](https://github.com/vitrixLab/trade/issues/60) `OBS-adffd192c741c6e7`. Fourteen [cost tests](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_cost_semantics.py#L261-L449) and four [USD tests](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_usd_contract.py#L28-L96) passed. Invalid inputs left zero rows and seven accepted records reopened with consistent USD cents. Legacy model conversion passed. Historical 83 requests at 771aa07, backfill, external clients and cutoff checks remain unverified. A10 owns arithmetic.

## Reproduction

From QA backend with the above environment and jsonschema 4.25.1, set PYTHONPATH to include tests and installed dependencies. Run each Python block separately via `python -B -` on standard input. The second block prints observations, so exit zero alone does not show conformance. It creates drift only in disposable tables.

```python
import os, tempfile, unittest, sys, sqlite3
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp:
    os.environ['DATABASE_URL'] = 'sqlite:///' + Path(tmp,'a04.db').as_posix()
    import fastapi, sqlalchemy
    print(sys.version, sqlite3.sqlite_version,fastapi.__version__,sqlalchemy.__version__)
    names = ['test_cost_semantics','test_usd_contract']+['test_deployment.DeploymentTests.test_'+s for s in ['migration_upgrades_a_populated_legacy_database','failed_integrity_check_rolls_back_the_migration','initializer_rolls_back_new_tables_on_failure','committed_plans_and_concurrent_chat_turns_survive_reconnect']]+['test_workspace_plans.WorkspacePlansTests.test_'+s for s in ['foreign_keys_reject_bad_plan_evidence','concurrent_decisions_one_409','idempotency_retry_returns_same_plan','idempotency_different_content_409','idempotency_same_key_different_plan_409','archived_decision_key_cannot_replay_a_replacement','cursor_total_stable_across_pages']]
    suite = unittest.defaultTestLoader.loadTestsFromNames(names)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    from app.db.session import engine
    engine.dispose()
    sys.exit(not result.wasSuccessful())
```

```python
import tempfile,os,json
from pathlib import Path
from datetime import datetime
from jsonschema import Draft202012Validator as V, FormatChecker
from referencing import Registry,Resource
schemas={p.name.split('.')[0]:json.loads(p.read_text(encoding='utf-8')) for p in Path('../schemas').glob('*.schema.json')}
registry=Registry().with_resources((s['$id'],Resource.from_contents(s)) for s in schemas.values() if '$id' in s)
for s in schemas.values(): V.check_schema(s)
print('schemas',len(schemas))
for fixture,name in [('events','event'),('market-bars','market-bar'),('portfolio-snapshot','portfolio-snapshot'),('research-finding','research-finding')]:
    data=json.loads(Path('../examples/'+fixture+'.sample.json').read_text(encoding='utf-8'))
    rows=data if isinstance(data,list) else [data]
    v=V(schemas[name],registry=registry,format_checker=FormatChecker())
    print(fixture,len(rows),[(str(e.json_path),e.validator) for r in rows for e in v.iter_errors(r)][:10])
with tempfile.TemporaryDirectory() as tmp:
    os.environ['DATABASE_URL']='sqlite:///'+Path(tmp,'a04.db').as_posix()
    from test_workspace_plans import WorkspacePlansTests as W, ORIGIN
    from app.db.session import engine
    from pa_site import initialize_storage
    W.setUpClass()
    w=W()
    try:
        w.setUp()
        root='/api/v1/workspaces/ws-alpha'
        e=w._post(w.client,root+'/evidence',{'source':'test','observed_at':'2026-12-04T12:00:00+08:00'}).json()
        def twice(client,path,body,key,field):
            replies=[w._post(client,path,body,{'Idempotency-Key':key}) for _ in range(2)]
            print(field,[(r.status_code,r.json().get(field)) for r in replies])
            return replies[0].json()
        plan=twice(w.client,root+'/plans',{'summary':'test','evidence_edition_ids':[e['edition_id']]},'submit-a04','submitted_at')
        url=root+'/plans/'+plan['plan_id']
        twice(w._as('user-reviewer'),url+'/decisions',{'outcome':'approved','reason':'checked'},'decision-a04','decided_at')
        for p in [url,root+'/plans?status=decided']:
            row=w.client.get(p,headers={'Origin':ORIGIN}).json()
            if 'plans' in row: row=row['plans'][0]
            print(row['submitted_at'],row['decision']['decided_at'],[(o['created_at'],o['observed_at']) for o in row.get('evidence_editions',[])])
        print('created',e['created_at'],e['observed_at'])
    finally: w.doCleanups()
    initialize_storage(engine)
    with engine.begin() as c:
        print('FK',c.exec_driver_sql('PRAGMA foreign_keys').scalar())
        for table in ['workspace_invitations','idempotency_keys']:
            c.exec_driver_sql('CREATE TABLE t AS SELECT * FROM '+table)
            c.exec_driver_sql('DROP TABLE '+table)
            c.exec_driver_sql('ALTER TABLE t RENAME TO '+table)
        for h in ['hash-one','hash-two']:
            c.exec_driver_sql("INSERT INTO idempotency_keys(workspace_id,actor_id,operation,client_key,request_hash) VALUES ('w','a','submit_plan','k',?)",(h,))
    initialize_storage(engine)
    with engine.begin() as c:
        print('retained',c.exec_driver_sql('SELECT request_hash FROM idempotency_keys').all())
        for n in ['i1','i2']:
            c.exec_driver_sql("INSERT INTO workspace_invitations VALUES (?,'w','x@example.test','viewer','same',0,'a',NULL,CURRENT_TIMESTAMP)",(n,))
        print('duplicate count',c.exec_driver_sql('SELECT count(*) FROM workspace_invitations').scalar())
    engine.dispose()
```
