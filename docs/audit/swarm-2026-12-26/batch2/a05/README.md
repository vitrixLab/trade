# A05 | Authentication, roles and workspace isolation

**55 tests passed, zero skips. Two-workspace isolation remains unverified.** [Role matrix](role-matrix.csv) covers 18 cases for 12 distinct Batch 1 occurrences, three checked and nine unchecked. A05 case numbers identify evidence. The OBS identifiers preserve source lines and aliases pending canonical mapping under [#135](https://github.com/vitrixLab/trade/issues/135). No checklist changes or independent acceptance.

## What the run established

The [role contract](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/saas/multi-tenant-database.md#L30-L31) assigns access per workspace. The [membership dependency](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/workspace_plans.py#L47-L75) matches user, workspace and active status. Owner invitations, analyst submissions, reviewer decisions and viewer write denials passed in the seeded workspace. The [browser tests for the demo](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/team-workspace.spec.ts#L39-L73) were outside this run.

| Priority follow-up | Evidence limit and next action |
|---|---|
| [#102](https://github.com/vitrixLab/trade/issues/102) · API and database | The [fixture](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_workspace_plans.py#L69-L144) seeds only one workspace. The [foreign edition test](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_workspace_plans.py#L296-L306) references an absent ID. Obtain two real synthetic workspaces, a shared user with different roles, revocation and PostgreSQL runtime evidence. |
| [#53](https://github.com/vitrixLab/trade/issues/53) · API and independent QA | The [submitter test](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_workspace_plans.py#L440-L451) exercises the owner denial before the [distinct reviewer check](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/workspace_plans.py#L784-L805). Verify reviewer eligibility after a role change, viewer reads, concurrent invitation acceptance, limits, proxy caching and independent browser sessions. |
| [#112](https://github.com/vitrixLab/trade/issues/112) and [PR #116](https://github.com/vitrixLab/trade/pull/116) · API | Chat rejects blank subjects. Positive history tests [override authentication](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_ai_research.py#L236-L248). Verify a valid signed subject through to history and document second-origin transport separately. |

## Reproduction

OpenAI Codex GPT-6, A05, 2026-12-26 05:52–05:53 UTC. [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) compared with [audit checkout](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0) using the command below. The comparison returned 0. Tests ran in the clean audit checkout with disposable SQLite, local synthetic identities, mocked provider calls and a fresh process key. No live endpoints. The local Windows environment used Python 3.12.5, FastAPI 0.165.0, Pydantic 2.14.4, SQLAlchemy 2.0.58, HTTPX 0.29.0 and PyJWT 2.15.1. Several differ from [repository pins](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/requirements.txt). Starlette reported deprecation warnings for HTTPX and the 422 constant.

```sh
git diff --exit-code 6308ab21a3982bd859aa91b75ea820c349a5f285 HEAD -- backend docs/saas docs/database
cd backend
python -B - <<'PY'
import os, secrets, sys, tempfile, unittest
from pathlib import Path
os.environ.update(SECRET_KEY=secrets.token_hex(32), DEBUG="false", ENVIRONMENT="development",
                  OPENROUTER_API_KEY="", GOOGLE_CLIENT_ID="", BETA_INVITE_SHA256="")
sys.path.insert(0, "tests")
with tempfile.TemporaryDirectory() as tmp:
    os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(tmp) / "db")
    methods = ["mock_trade_cache_history_and_owner_boundary", "mock_trade_requires_authentication",
               "chat_rejects_missing_or_blank_subject", "ai_endpoints_require_researcher_authentication",
               "chat_uses_submitter_scoped_history_and_context"]
    names = ["test_account", "test_workspace_plans"]
    names.extend("test_ai_research.AIResearchEndpointTests.test_" + m for m in methods)
    suite = unittest.defaultTestLoader.loadTestsFromNames(names)
    sys.exit(not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful())
PY
```

Equivalent shell invocation above. The original run took 51.817 seconds for eight account tests, 42 workspace tests and five research tests. Evidence is local and pending independent reproduction. Source assignee vitrixLab is recorded separately from accountable owner, backup and reviewer, all unconfirmed. The coordinator should confirm these at the Batch 2 handoff and request Batch 6 reproduction against the same pins. Historical PR heads, deployed sign-in, browser acceptance and database release gates remain open.
