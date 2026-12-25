# Paper trade journal

The /research pilot uses one existing QA researcher (openrouter-smoke).
Only designate the operator entitled to that entire history. Changing the
email transfers access to it. Keep this feature disabled for other accounts.

On vitrixlab2, create a temporary seven-day credential in a private file
from ~/trade-ai/backend. This uses the same signer as pa_mock_trade.py.
The researcher bearer token grants other researcher API privileges too.
Keep it in a trusted server environment only.

```bash
umask 077
.venv/bin/python -I -B - <<'PY'
import time
from pathlib import Path
from dotenv import dotenv_values
from jose import jwt
directory = Path.home() / "trade-data"
cfg = dotenv_values(directory / ".env", interpolate=False)
key = cfg["SECRET_KEY"]
if not key or len(key) < 32:
    raise SystemExit("Check the AI backend signing configuration")
token = jwt.encode({"sub":"openrouter-smoke", "role":"researcher",
                    "exp":int(time.time()) + 7*86400},
                   key, algorithm=cfg.get("ALGORITHM") or "HS256")
with (directory / "paper-pilot.token").open("x") as out:
    out.write(token)
PY
```

Set these private Next.js environment variables for the trusted QA deployment.
Use the secret manager and remove the temporary file after import.
Never put credentials in chat, build logs, Git or NEXT_PUBLIC variables.

- AI_BACKEND_ORIGIN = https://vitrixlab2.pythonanywhere.com
- PAPER_PILOT_EMAIL = exact email returned by the signed-in account session
- PAPER_RESEARCH_TOKEN = contents of ~/trade-data/paper-pilot.token

Keep BACKEND_ORIGIN pointed at the account service. Redeploy the frontend.
Open /research with a completed pilot profile and choose a trading pair.
Market analysis uses a fresh provider observation and the research memo API.
Check quote is free. Run or reuse reopens the latest memo for that pair in
this browser tab. Generate fresh requests a new memo after confirmation.
Saved runs lists the tab's market memos by pair. Close the tab after use.
The AI backend also stores generated memos under the pilot researcher.

For the original BTC/USD paper example, choose Simulation and Saved runs.
Check the original sample ID under Original input and run details.
Run or reuse generates on cache miss. Generate fresh always requests a new run.
Remove the pilot settings and redeploy to disable the journal. Renew the
credential before expiry for continued access. OpenRouter keys and the JWT
signing secret stay on PythonAnywhere.

To test locally, run node tests/paper-bff.mjs from frontend after a production
build. Ports 18730–18732 must be free. The test uses synthetic credentials.
