# Provision the OpenRouter AI backend on a second PythonAnywhere server

This runbook provisions the OpenRouter-backed research API on a separate PythonAnywhere account while the existing research and review backend at `vitrixlab.pythonanywhere.com` stays unchanged. Both servers run the same FastAPI application from a Git checkout; only the new server is configured with `AI_PROVIDER=openrouter`.

The new server is intended to be reached through the Vercel same-origin proxy. Vercel rewrites `/api/v1/ai/*` to `AI_BACKEND_ORIGIN` when that variable is set; all other `/api/v1/*` requests continue to use `BACKEND_ORIGIN`. If `AI_BACKEND_ORIGIN` is not set, AI requests stay on the primary backend. The deployment model is Git-based; do not build or upload ZIP artifacts.

## Free account limits

The [existing PythonAnywhere guide](deployment.md#free-account-limits) lists the shared limits checked in December 2026. The application-level deployment target is the separately configured hostname `vitrixlab2.pythonanywhere.com`; the deployment commands also assert the PythonAnywhere username and hostname before changing that site.

Provider billing and tenancy metadata (legal account owner, data-centre region, subscription expiry and renewal contact) is not exposed by this repository or the running application. Do not infer or fabricate those values from source code, environment variable names, DNS, HTTP responses or the deployment date. They belong in the provider's private account inventory, not this code runbook or GitHub acceptance evidence. The code-based acceptance checks are the configured hostname, isolated account/home directory, successful health and authenticated AI smoke tests, and confirmation that the primary backend remains unchanged.

| Resource | Check |
| --- | --- |
| One web app, one worker, one-month expiry | The second deployment uses the separately configured `vitrixlab2` account and `vitrixlab2.pythonanywhere.com` hostname. Confirm the applicable plan limits in the provider dashboard before allocating or renewing a site. |
| 512 MiB shared storage | Budget for the Git checkout, virtual environment, PythonAnywhere CLI, SQLite database and backups. Install only `requirements-pythonanywhere.txt` with `--no-cache-dir`. |
| 100 CPU-seconds per day for consoles and tasks | This covers installs and manual commands, not web requests. |
| Outbound allowlist | The web worker must reach `openrouter.ai`. Verify this from the account before relying on it. If blocked, request allowlisting from PythonAnywhere or choose another host; do not work around the allowlist. |
| Background jobs | New free accounts have no scheduled tasks or always-on workers. The AI endpoints are synchronous and need no Celery, Redis or background job. |

## Prerequisites

- Owner authorization to create the second PythonAnywhere account and site.
- An OpenRouter API key with an explicit spend cap and a chosen model ID from the OpenRouter model catalog (for example `openai/gpt-4o-mini`; confirm current availability and pricing before use).
- Read-only Git access to `https://github.com/vitrixLab/trade.git`. Never store a token in the repository, remote URL, shell history or logs.
- The Vercel project environment where the frontend runs.

The commands below use `~/trade-ai` for the checkout. The launcher stores private state in `~/trade-data` on the selected account's home directory.

The table records the deployment reported on 19 December 2026 in [the second-server deployment issue](https://github.com/vitrixLab/trade/issues/112). Verify the active checkout and account dashboard before an update.

| Item | Value |
| --- | --- |
| Account and hostname | `vitrixlab2` / `vitrixlab2.pythonanywhere.com` |
| Git checkout | `/home/vitrixlab2/trade-ai` |
| Last reported Git origin and branch | `https://github.com/vitrixLab/trade.git` / `qa/fe-localhost-eye-test` |
| Last reported deployment | [OpenRouter implementation](https://github.com/vitrixLab/trade/commit/385391a062632c11c7bcf7520884671020263b63) (2026-12-19) |
| Private state | `/home/vitrixlab2/trade-data` |
| ASGI serve wrapper | `/home/vitrixlab2/trade-ai-serve.sh` |

> **Redeployment pending before broad exposure.** The last reported deployment predates the OpenRouter attempt limiter and mandatory JWT `sub` check. The [QA v2 merge](https://github.com/vitrixLab/trade/commit/e1cc9e91774120c138e28d0e14d0186761bbf857) includes both controls. It does not establish which revision the PythonAnywhere worker runs.

Redeploy the second host to an approved release SHA containing that merge using [updates and rollback](#8-updates-and-rollback). Confirm the host checkout matches the approved SHA after reload. Run the [deployment checks](#7-verify-the-deployment) and verify health, an authenticated AI smoke request and continued isolation of the primary backend. Keep broad access disabled until all checks pass. Record the running SHA, verification date and sanitized results in [the deployment issue](https://github.com/vitrixLab/trade/issues/112). Keep billing, tenancy and renewal information in the private provider inventory.

## 1. Verify egress and create the checkout

The [reported second host](https://github.com/vitrixLab/trade/issues/112) used `qa/fe-localhost-eye-test`. For a new checkout, select `qa/fe-localhost-eye-test-v2` only after the [runbook follow-up](https://github.com/vitrixLab/trade/pull/115) lands there. Verify the approved release includes the [QA v2 merge](https://github.com/vitrixLab/trade/commit/e1cc9e91774120c138e28d0e14d0186761bbf857). Use `main` only after separate promotion. Neither review branch is a deployment target.

In Bash, set `trade_domain` from the verified dashboard and `reviewed_branch` and `approved_sha` from the approved release record. Repeat this after opening a new console. These commands target only the recorded second account and hostname. Stop on any failed block. Report a non-200 egress result before proceeding.

```bash
(
set -euo pipefail
test "$(id -un)" = vitrixlab2
test "$trade_domain" = vitrixlab2.pythonanywhere.com
case "$reviewed_branch" in
  qa/fe-localhost-eye-test-v2|main) ;;
  *) exit 1 ;;
esac
[[ "$approved_sha" =~ ^[0-9a-f]{40}$ ]]
status=$(curl -sS -o /dev/null -w '%{http_code}' https://openrouter.ai/api/v1/models)
echo "OpenRouter HTTP $status"
test "$status" = 200
git clone --branch "$reviewed_branch" --single-branch \
  https://github.com/vitrixLab/trade.git "$HOME/trade-ai"
cd "$HOME/trade-ai"
test "$(git remote get-url origin)" = https://github.com/vitrixLab/trade.git
changes=$(git status --porcelain)
test -z "$changes"
test "$(git rev-parse HEAD)" = "$approved_sha"
git merge-base --is-ancestor e1cc9e91774120c138e28d0e14d0186761bbf857 "$approved_sha" || exit 1
)
```

The clone tracks a single branch. For an approved promotion, fetch the new branch explicitly and check that the approved revision contains the running revision. If the histories diverge, preserve the existing checkout and validate a separate fresh checkout before cutover. Never reset the running host to reconcile branches. Use the backup and update procedure in [section 8](#8-updates-and-rollback).

Do not update a host with local edits, divergent history or a different remote. Record the previous runnable SHA before changing anything.

## 2. Install the web dependencies

```bash
cd "$HOME/trade-ai/backend" || exit 1
python3.11 -m venv .venv || exit 1
.venv/bin/python -m pip install --no-cache-dir -r requirements-pythonanywhere.txt || exit 1
.venv/bin/python -m pip check
```

The web requirements include `httpx` for the OpenRouter client. Do not install `requirements.txt` on the free PythonAnywhere profile; it carries the VPS worker stack.

## 3. Initialize private storage

```bash
cd "$HOME/trade-ai/backend" || exit 1
.venv/bin/python pa_site.py init "$trade_domain" || exit 1
chmod 600 "$HOME/trade-data/.env"
```

Initialization creates `~/trade-data/.env`, restricts `ALLOWED_HOSTS` to the account's hostname and creates the SQLite database. It also attempts one market-data collection when `latest.json` is missing; AI endpoints do not depend on that snapshot. `/api/v1/market/collection` returns HTTP 503 until a snapshot exists. If the account should also serve the market snapshot, run `.venv/bin/python pa_site.py collect` manually.

## 4. Configure the private environment

Edit `~/trade-data/.env` and keep the generated `SECRET_KEY`, `ALLOWED_HOSTS`, `DATABASE_URL` and `MARKET_DATA_DIR` values. Add:

```dotenv
AI_PROVIDER=openrouter
AI_MODEL=openai/gpt-4o-mini
OPENROUTER_API_KEY=YOUR_OPENROUTER_KEY
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_SITE_URL=https://trade-coral-ten.vercel.app
OPENROUTER_APP_TITLE=Trade Research API
OPENROUTER_TIMEOUT_SECONDS=30
OPENROUTER_MAX_TOKENS=1024
OPENROUTER_MAX_RETRIES=1
OPENROUTER_MAX_INPUT_CHARS=120000
```

- `AI_MODEL` must be a valid OpenRouter model ID. `OPENROUTER_SITE_URL` and `OPENROUTER_APP_TITLE` are optional attribution headers sent to OpenRouter.
- Keep `CORS_ORIGINS=[]` when Vercel proxies `/api/v1/ai/*` same-origin. If the browser calls this host directly, add the exact frontend origin to `CORS_ORIGINS` and review cookie/session behavior before enabling it.
- The AI endpoints use the researcher bearer credential verified by `require_researcher`. Google sign-in variables are only needed if this server also serves browser sessions; `/api/v1/auth/*` remains on the primary backend in the proxied layout.
- Require a nonblank JWT `sub` for each researcher. [The provider limiter](https://github.com/vitrixLab/trade/blob/3da360f34ae5301162feb9075c6bb6fccdedd283/backend/app/ai/openrouter.py#L42) counts every outbound attempt, including retries, across research, summary and chat. Each worker permits 10 attempts per subject and 120 total per rolling minute. Excess requests receive HTTP 429. Counters reset on restart and are independent across workers.
- Configure a spend cap in the OpenRouter key settings. The API fails closed with HTTP 503 until `AI_PROVIDER`, `OPENROUTER_API_KEY` and `AI_MODEL` are all configured.

## 5. Create the ASGI web app

Generate a PythonAnywhere API token under **Account → API Token**, then open a fresh Bash console so the `pa` CLI can authenticate. Check for an existing site before allocating the free slot.

On the free plan, the ASGI command environment does not receive the outbound proxy variables that WSGI web apps and interactive consoles have. Without them, OpenRouter requests fail with `httpx.ConnectError: [Errno 101] Network is unreachable` and the AI endpoint returns HTTP 502. Create a serve wrapper that supplies the proxy defaults, then point the website at the wrapper:

```bash
(
set -euo pipefail
test "$(id -un)" = vitrixlab2
test "$trade_domain" = vitrixlab2.pythonanywhere.com
command -v pa || python3.11 -m pip install --user --no-cache-dir pythonanywhere
pa website get
)
```

Continue only if the account has no existing site. Review any existing wrapper separately before replacing it.

```bash
(
set -euo noclobber
test "$(id -un)" = vitrixlab2
test "$trade_domain" = vitrixlab2.pythonanywhere.com
cat > "$HOME/trade-ai-serve.sh" <<'SH'
#!/bin/bash
set -euo pipefail
export HOME="${HOME:-/home/$(id -un)}"
export http_proxy="${http_proxy:-${HTTP_PROXY:-http://proxy.server:3128}}"
export https_proxy="${https_proxy:-${HTTPS_PROXY:-http://proxy.server:3128}}"
export HTTP_PROXY="${HTTP_PROXY:-$http_proxy}"
export HTTPS_PROXY="${HTTPS_PROXY:-$https_proxy}"
export no_proxy="${no_proxy:-${NO_PROXY:-localhost,127.0.0.1,localaddress,.localdomain.com,/var/run/docker.sock}}"
export NO_PROXY="${NO_PROXY:-$no_proxy}"
exec "$HOME/trade-ai/backend/.venv/bin/python" "$HOME/trade-ai/backend/pa_site.py" serve
SH
chmod 700 "$HOME/trade-ai-serve.sh"
bash -n "$HOME/trade-ai-serve.sh"

pa website create --domain "$trade_domain" \
  --command "/bin/bash $HOME/trade-ai-serve.sh"
pa website get --domain "$trade_domain"
)
```

The wrapper keeps any proxy values supplied by the environment and only fills in defaults. A successful `curl` from an interactive console does not prove the ASGI command has egress. Keep `$HOME/trade-ai-serve.sh` outside the Git checkout so updates do not overwrite it.

The detailed `pa website get` output identifies the server and error log paths. The launcher binds Uvicorn to PythonAnywhere's `DOMAIN_SOCKET` with one worker.

## 6. Route AI requests through Vercel

In the target Vercel environment set:

```dotenv
AI_BACKEND_ORIGIN=https://YOUR_SECOND_ACCOUNT.pythonanywhere.com
```

Leave `BACKEND_ORIGIN` pointing at the existing primary backend. Redeploy Vercel after changing either value. Verify on a preview deployment that `/api/v1/health`, `/api/v1/market/collection` and non-AI routes still use the primary origin, while `/api/v1/ai/*` uses the new origin. Only set `AI_BACKEND_ORIGIN` when the second server is ready; unsetting it returns AI requests to the primary backend.

## 7. Verify the deployment

On the second PythonAnywhere account, check the key in `~/trade-data/.env`
directly with curl. The default check performs no model generation.

```bash
cd "$HOME/trade-ai/backend" && .venv/bin/python -I -B pa_openrouter.py
```

Optionally send one potentially billable synthetic prompt to the configured
`AI_MODEL` with `.venv/bin/python -I -B pa_openrouter.py --generate` from the same
directory. Neither check prints the key or response body. HTTP 401 indicates
authentication failure. For HTTP 403 or curl connection errors check the console's
outbound proxy and provider access. These direct checks do not exercise the
ASGI worker, application authentication, database or Vercel proxy.

Basic health and unauthenticated rejection:

```bash
curl -fsS "https://$trade_domain/api/v1/health"
curl -sS -o /dev/null -w 'Unauthenticated AI HTTP %{http_code}\n' \
  -X POST "https://$trade_domain/api/v1/ai/summarize" \
  -H 'Content-Type: application/json' \
  -d '{"topic":"smoke","texts":["Synthetic smoke-test text."]}'
```

Expect HTTP 200 for health with `research_only: true` and `autonomous_execution: false`, and HTTP 401 for the unauthenticated AI call.

Authenticated provider smoke test (one billable OpenRouter request). The token is short-lived and is not written to disk:

```bash
cd "$HOME/trade-ai/backend" || exit 1
TOKEN=$(.venv/bin/python - <<'PY'
import time
from pathlib import Path
from jose import jwt
from app.core.config import Settings

config = Settings(_env_file=Path.home() / "trade-data" / ".env")
print(jwt.encode(
    {"sub": "openrouter-smoke", "role": "researcher", "exp": int(time.time()) + 300},
    config.SECRET_KEY,
    algorithm=config.ALGORITHM,
))
PY
)
curl -fsS -X POST "https://$trade_domain/api/v1/ai/summarize" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"topic":"provisioning smoke test","texts":["Synthetic smoke-test text; no market data."]}'
unset TOKEN
```

Expect HTTP 200 with `summary`, `key_points`, `evidence_classification: "HYPOTHESIS"`, `model_used`, the research-only and human-review flags, and `generated_at`. The response also carries the research disclaimer. If it returns 503, check `AI_PROVIDER`, `OPENROUTER_API_KEY` and `AI_MODEL` in `~/trade-data/.env` and reload. If it returns 502, check OpenRouter key validity, credits, model ID, the account's outbound access, and confirm the web app command uses the proxy-aware `$HOME/trade-ai-serve.sh` wrapper from section 5.

Also confirm the frontend proxy path with a signed-in preview session or an equivalent bearer request through the Vercel deployment. Record the deployed SHA, verification date, statuses and any sanitized errors; never record keys, tokens or full private payloads.

## 8. Updates and rollback

Set the three release variables from [section 1](#1-verify-egress-and-create-the-checkout). Pause writes and confirm the worker uses the launcher-generated SQLite configuration. For a custom database or a worker environment override, stop and arrange a separate verified backup. Run this entire block together in Bash. Keep the backup directory private.

```bash
(
set -euo pipefail
test "$(id -un)" = vitrixlab2
test "$trade_domain" = vitrixlab2.pythonanywhere.com
case "$reviewed_branch" in
  qa/fe-localhost-eye-test-v2|main) ;;
  *) exit 1 ;;
esac
[[ "$approved_sha" =~ ^[0-9a-f]{40}$ ]]
umask 077
cd "$HOME/trade-ai"
test "$(git remote get-url origin)" = https://github.com/vitrixLab/trade.git
changes=$(git status --porcelain)
test -z "$changes"
git fetch origin "refs/heads/$reviewed_branch:refs/remotes/origin/$reviewed_branch" || exit 1
test "$(git rev-parse "origin/$reviewed_branch")" = "$approved_sha" || exit 1
git merge-base --is-ancestor e1cc9e91774120c138e28d0e14d0186761bbf857 "$approved_sha" || exit 1
git merge-base --is-ancestor HEAD "$approved_sha" || exit 1
data="$HOME/trade-data"
test -z "${DATABASE_URL+x}"
test "$(grep -c '^DATABASE_URL=' "$data/.env")" = 1
grep -Fxq "DATABASE_URL=\"sqlite:///$data/research.sqlite\"" "$data/.env"
test -s "$data/research.sqlite"
backup_dir=$(mktemp -d "$data/backup-ai-XXXXXXXX")
echo "Backup directory: $backup_dir"
git rev-parse HEAD > "$backup_dir/previous-sha"
cp "$data/.env" "$backup_dir/.env"
sqlite3 -readonly "$data/research.sqlite" ".backup '$backup_dir/research.sqlite'"
test "$(sqlite3 -readonly "$backup_dir/research.sqlite" 'PRAGMA quick_check;')" = ok
if [ "$(git branch --show-current)" != "$reviewed_branch" ]; then
  git switch --no-track -c "$reviewed_branch" "$approved_sha" || exit 1
fi
git merge --ff-only "$approved_sha" || exit 1
test "$(git rev-parse HEAD)" = "$approved_sha" || exit 1
cd backend
.venv/bin/python -m pip install --no-cache-dir -r requirements-pythonanywhere.txt
.venv/bin/python -m pip check
.venv/bin/python pa_site.py init "$trade_domain"
pa website reload --domain "$trade_domain"
)
```

A failure stops subsequent commands. Changes already made to the checkout, environment or schema persist. Keep writes paused until [deployment checks](#7-verify-the-deployment) pass after the update or rollback. To roll back, check out the prior recorded runnable SHA, reinstall dependencies if they changed, rerun `pa_site.py init "$trade_domain"`, reload and verify. Database migrations may need the pre-update SQLite backup restored when rolling back across a schema change. Since this is a separate host, rolling it back does not affect the primary research backend; unset `AI_BACKEND_ORIGIN` on Vercel if AI traffic should return to the primary server instead.

## Operational notes

### Paper trade analysis on PythonAnywhere 2

From `~/trade-ai/backend`, run `.venv/bin/python -I -B pa_mock_trade.py` for a
free offline BTC/USD simulation. The example assumes exact fills and 10 basis
points per side. P&L is rounded once to cents after both fees. Stop and target
are alternative hypothetical fills, not predictions.

Append `--generate` for one potentially billable OpenRouter request with the
model and key in `~/trade-data/.env`. The runner uses the backend research
prompt and memo validator. It sends synthetic data only and prints the result
without saving a record or placing orders. This checks the provider path
directly. The hosted API, browser login and Vercel proxy are separate checks.

### Saved paper trade runs on vitrixlab2

After updating the QA branch and reloading the ASGI site, run these from
`~/trade-ai/backend` in the private operator console.

```bash
.venv/bin/python -I -B pa_mock_trade.py --api
.venv/bin/python -I -B pa_mock_trade.py --history
```

The console signs a five-minute researcher token for `openrouter-smoke`.
The first command checks the returned sample against both the cache and
history. Use `--refresh` to deliberately pay for another generation.
Earlier direct CLI runs are outside this history.

With a researcher bearer token, use `/api/v1/ai/mock-trades` on the AI host.

- POST without a body reuses the latest matching sample or calls OpenRouter
  for the fixed synthetic BTC/USD case. POST with `?cache_only=true` returns
  404 on a miss without generating. POST with `?refresh=true` appends a run.
- GET with `?limit=10&offset=0` reads the caller's history newest first.
  Follow `next_offset` until null. The maximum page size is 50.

The existing persistent `research_records` table stores validated input,
output and generation metadata under kind `mock_trade`. It also serves as
the cache, scoped by caller, prompt, scenario and model configuration.
Entries have no automatic expiry. Cache hits do not append rows.
Keep DEBUG disabled and the database outside the checkout.

- Async Celery tasks `ai.generate_research_memo` and `ai.generate_signal` remain unimplemented and fail explicitly. The PythonAnywhere profile has no Redis or Celery; use the synchronous `/api/v1/ai/research` and deterministic `/api/v1/ai/signal` endpoints.
- `/api/v1/ai/signal` never calls OpenRouter and remains deterministic.
- AI outputs are research artifacts: evidence classification, disclaimers and human-review flags are preserved, and no endpoint places or authorizes orders.
- Research inputs are sent to OpenRouter to produce a response. Do not send secrets, credentials or personal data to the AI endpoints.
- The [canonical linking and indexing protocol](https://github.com/vitrixLab/trade/issues/29#issuecomment-7771058121) and [Git deployment](https://github.com/vitrixLab/trade/issues/108) and [ZIP removal](https://github.com/vitrixLab/trade/issues/111) govern deployment maintenance and removal of obsolete ZIP instructions.

_AI disclosure · OpenAI Codex · GPT-6 · Deployment review remediation and local QA · 2026-12-20 · No live host verification or deployment._
