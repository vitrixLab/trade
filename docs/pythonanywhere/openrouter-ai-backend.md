# Provision the OpenRouter AI backend on a second PythonAnywhere server

This runbook provisions the OpenRouter-backed research API on a separate PythonAnywhere account while the existing research and review backend at `vitrixlab.pythonanywhere.com` stays unchanged. Both servers run the same FastAPI application from a Git checkout; only the new server is configured with `AI_PROVIDER=openrouter`.

The new server is intended to be reached through the Vercel same-origin proxy. Vercel rewrites `/api/v1/ai/*` to `AI_BACKEND_ORIGIN` when that variable is set; all other `/api/v1/*` requests continue to use `BACKEND_ORIGIN`. If `AI_BACKEND_ORIGIN` is not set, AI requests stay on the primary backend. The deployment model is Git-based; do not build or upload ZIP artifacts.

## Free account limits

The [existing PythonAnywhere guide](deployment.md#free-account-limits) lists the shared limits checked in December 2026. For this second account, verify these points before provisioning:

| Resource | Check |
| --- | --- |
| One web app, one worker, one-month expiry | A separate free account is required because the primary account's single slot is already occupied. Record the account owner, hostname, region, expiry and renewal owner. |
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

## 1. Verify egress and create the checkout

Open a Bash console on the new PythonAnywhere account:

```bash
curl -fsS -o /dev/null -w 'OpenRouter HTTP %{http_code}\n' https://openrouter.ai/api/v1/models
trade_domain="$USER.pythonanywhere.com"  # EU accounts: "$USER.eu.pythonanywhere.com"
git clone --branch feat/112-openrouter-ai-backend-pythonanywhere --single-branch \
  https://github.com/vitrixLab/trade.git "$HOME/trade-ai"
cd "$HOME/trade-ai"
git rev-parse HEAD
```

The OpenRouter check should return HTTP 200. Stop and report the result if it does not; the free outbound allowlist restricts destinations. Record the checked-out SHA as the first deployed revision.

For later updates, fast-forward only and preserve any local edits for separate review:

```bash
cd "$HOME/trade-ai"
git fetch origin
git merge --ff-only origin/<reviewed-branch-or-main>
git rev-parse HEAD
```

Do not update a host with local edits, divergent history or a different remote. Record the previous runnable SHA before changing anything.

## 2. Install the web dependencies

```bash
cd "$HOME/trade-ai/backend"
python3.11 -m venv .venv
.venv/bin/python -m pip install --no-cache-dir -r requirements-pythonanywhere.txt
.venv/bin/python -m pip check
```

The web requirements include `httpx` for the OpenRouter client. Do not install `requirements.txt` on the free PythonAnywhere profile; it carries the VPS worker stack.

## 3. Initialize private storage

```bash
cd "$HOME/trade-ai/backend"
.venv/bin/python pa_site.py init "$trade_domain"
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
- Configure a spend cap in the OpenRouter key settings. The API fails closed with HTTP 503 until `AI_PROVIDER`, `OPENROUTER_API_KEY` and `AI_MODEL` are all configured.

## 5. Create the ASGI web app

Generate a PythonAnywhere API token under **Account → API Token**, then open a fresh Bash console so the `pa` CLI can authenticate. Check for an existing site before allocating the free slot.

```bash
trade_domain="$USER.pythonanywhere.com"  # EU accounts: "$USER.eu.pythonanywhere.com"
command -v pa || python3.11 -m pip install --user --no-cache-dir pythonanywhere
pa website get
pa website create --domain "$trade_domain" \
  --command "$HOME/trade-ai/backend/.venv/bin/python $HOME/trade-ai/backend/pa_site.py serve"
pa website get --domain "$trade_domain"
```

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
cd "$HOME/trade-ai/backend"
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

Expect HTTP 200 with `summary`, `key_points`, `evidence_classification: "HYPOTHESIS"`, `model_used`, the research-only and human-review flags, and `generated_at`. The response also carries the research disclaimer. If it returns 503, check `AI_PROVIDER`, `OPENROUTER_API_KEY` and `AI_MODEL` in `~/trade-data/.env` and reload. If it returns 502, check OpenRouter key validity, credits, model ID and the account's outbound access.

Also confirm the frontend proxy path with a signed-in preview session or an equivalent bearer request through the Vercel deployment. Record the deployed SHA, verification date, statuses and any sanitized errors; never record keys, tokens or full private payloads.

## 8. Updates and rollback

Before updating, back up the private configuration and a SQLite-consistent database copy:

```bash
backup_dir=$(mktemp -d "$HOME/trade-data/backup-ai-XXXXXXXX")
cp -p "$HOME/trade-data/.env" "$backup_dir/.env"
sqlite3 -readonly "$HOME/trade-data/research.sqlite" ".backup '$backup_dir/research.sqlite'"
```

If `DATABASE_URL` points to a different SQLite file, use that path. Then:

```bash
cd "$HOME/trade-ai"
git fetch origin
git merge --ff-only origin/<reviewed-branch-or-main>
cd backend
.venv/bin/python -m pip install --no-cache-dir -r requirements-pythonanywhere.txt
.venv/bin/python -m pip check
.venv/bin/python pa_site.py init "$trade_domain"
pa website reload --domain "$trade_domain"
```

Run the verification checks in section 7 after every update. To roll back, check out the prior recorded runnable SHA, reinstall dependencies if they changed, rerun `pa_site.py init "$trade_domain"`, reload and verify. Database migrations may need the pre-update SQLite backup restored when rolling back across a schema change. Since this is a separate host, rolling it back does not affect the primary research backend; unset `AI_BACKEND_ORIGIN` on Vercel if AI traffic should return to the primary server instead.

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
- The [canonical linking and indexing protocol](https://github.com/vitrixLab/trade/issues/29#issuecomment-7771058121) and tracking issues #108 and #111 govern deployment maintenance and removal of obsolete ZIP instructions.
