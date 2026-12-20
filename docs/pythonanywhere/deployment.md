# Deploy the research API on PythonAnywhere Free

This profile runs FastAPI as one native ASGI worker and keeps research records in a private SQLite database. The frontend and its USD price feed run on Vercel. These instructions target a new free account and Python 3.11. PythonAnywhere describes ASGI hosting as experimental, with limited management UI and provisional pricing. [ASGI hosting guide](https://help.pythonanywhere.com/pages/ASGICommandLine/)

A clean Python 3.11 installation of the web requirements used about 91 MiB locally on Linux ARM64. Budget separately for the PythonAnywhere CLI, SQLite files and backups. Actual usage depends on the host image and architecture.

## Free account limits

Checked 2 December 2026 against the provider's published limits.

| Resource | What it means for this project |
| --- | --- |
| One web app, one worker, one-month expiry | Use the account's HTTPS subdomain. Check the expiry and renew the app monthly. An existing site can occupy the only slot. [Free accounts](https://help.pythonanywhere.com/pages/FreeAccountsFeatures/) · [Expiry and renewal](https://blog.pythonanywhere.com/129/) |
| 512 MiB account disk, two consoles | The code, virtual environment, stored data and supporting tools share the quota. Install only the web requirements with pip caching disabled. Check disk usage on the Files page. [Disk quota](https://help.pythonanywhere.com/pages/DiskQuota/) |
| 100 CPU-seconds per day for consoles and tasks | This quota affects installs and manual collection. The web app is outside that particular CPU allowance. [CPU accounting](https://help.pythonanywhere.com/pages/WhatAreCPUSeconds/) |
| SQLite storage | Use the supplied SQLite profile for light write traffic. PythonAnywhere cautions about SQLite on its network filesystem. Hosted PostgreSQL is a paid add-on. New free accounts do not include MySQL. [Database options](https://help.pythonanywhere.com/pages/KindsOfDatabases/) |
| Restricted outbound HTTP(S) | The collector uses `api.gold-api.com`, `api.frankfurter.dev` and `api.binance.us`. All three appear on the free-account allowlist. Verify provider responses from the chosen region. Other quote providers in the Next.js frontend are contacted by Vercel. [Outbound allowlist](https://www.pythonanywhere.com/whitelist/) |
| Background jobs | New free accounts have no scheduled tasks. Always-on workers require a paid account. Accounts created before 15 January 2026 in the US or 8 January 2026 in the EU retain one daily task and MySQL. The five-minute VPS collector, Redis and Celery are outside this profile. [Scheduled tasks](https://help.pythonanywhere.com/pages/ScheduledTasks/) · [Always-on tasks](https://help.pythonanywhere.com/pages/AlwaysOnTasks/) · [Free accounts](https://help.pythonanywhere.com/pages/FreeAccountsFeatures/) |

## Inspect Git status before syncing

For the [operator status handoff](https://github.com/vitrixLab/trade/issues/55#issuecomment-7830494946),
run this standalone block in PythonAnywhere Bash before fetching or changing a checkout.
It needs no scripts from the PR. Run in the account that owns these directories.

```bash
(
  set -eu
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY
  inspect_trade_root() (
    label=$1
    dir="$HOME/$label"
    probe_git() { git --no-optional-locks -c core.fsmonitor=false "$@" 2>/dev/null; }
    if [ -L "$dir" ] || [ -L "$dir/.git" ]; then
      echo "$label: symlink; verify privately"
      exit 1
    fi
    if [[ "$label" == trade-sync && ! -e "$dir" && -x "$HOME" && -w "$HOME" ]]; then
      echo "trade-sync: absent; ready for initial clone"
      exit 0
    fi
    if [[ ! -d "$dir" || ! -x "$dir" || ! -r "$dir" ]]; then
      echo "$label: missing or inaccessible"
      exit 1
    fi
    if [ ! -e "$dir/.git" ]; then
      enclosing=$(probe_git -C "$dir" rev-parse --show-toplevel) || enclosing=
      if [ -n "$enclosing" ]; then
        if [ "$label" != trade/backend ] || ! [ "$enclosing" -ef "$HOME/trade" ]; then
          echo "$label: inside unexpected enclosing Git worktree; verify privately"
          exit 1
        fi
      fi
      echo "$label: no local Git metadata detected"
      [ "$label" != trade-sync ] || exit 1
      exit 0
    fi
    cd -P "$dir" 2>/dev/null || exit 1
    root=$(probe_git rev-parse --show-toplevel) || exit 1
    [ "$root" -ef . ] || exit 1
    report=$(probe_git status --porcelain=v2 --branch --untracked-files=normal --ignore-submodules=none) || exit 1
    head=unknown changes=no branch_match=no upstream_match=no
    while IFS= read -r line; do
      case "$line" in
        '# branch.oid '*) head=${line#\# branch.oid } ;;
        '# branch.head fix/55-pythonanywhere-backend') branch_match=yes ;;
        '# branch.upstream origin/fix/55-pythonanywhere-backend') upstream_match=yes ;;
        '# '*) ;;
        *) changes=yes ;;
      esac
    done <<< "$report"
    [[ "$head" == '(initial)' || "$head" =~ ^[0-9a-f]{40}$ ]] || exit 1
    printf '%s HEAD=%s changes=%s sync_branch=%s sync_upstream=%s\n' \
      "$label" "$head" "$changes" "$branch_match" "$upstream_match"
  )
  for label in trade trade/backend trade-sync; do
    if ! inspect_trade_root "$label"; then
      echo "STOP: cannot verify $label. Review locally."
      exit 1
    fi
  done
)
```

Share only the summary lines after reviewing them. The check examines each
directory as a possible Git root. If only `trade` has metadata, its status covers
the whole worktree, including tracked changes under `backend`. A nested directory
without its own metadata can still be part of that worktree. When a directory has
no local metadata, the block also tests for an unexpected enclosing Git worktree
outside the three managed paths and stops without printing the enclosing path.
`(initial)` means there is no commit yet. `changes=no` covers tracked and
untracked non-ignored paths only; ignored files are outside this status check.
The two sync flags compare local names only. Neither flag verifies the remote URL,
a reviewed revision or the running worker. On first use, `trade-sync: absent;
ready for initial clone` permits the pinned clone below after reviewing the live
paths. This status check creates nothing. For an existing checkout, stop on
missing or unexpected sync metadata, changes or errors. Preserve both trees.
Do not initialize Git in the existing application directory.

## Sync backend development with Git

Use a separate PythonAnywhere Bash checkout for [the Git sync PR](https://github.com/vitrixLab/trade/pull/56).
This updates only `~/trade-sync`. Leave the running `~/trade`, its virtual environment,
the earlier comparison checkout and private storage intact. Do not initialize Git
in a manually installed site. This branch contains the full repository.

After status review, use this block for [issue #55 staging sync](https://github.com/vitrixLab/trade/issues/55#pythonanywhere-bash-console-sync).
Run the status check, this sync block and then the comparison block below in
that order, all with the same independently reviewed full SHA.
Obtain the full 40-character SHA from the independently reviewed PR revision
before opening the console. A match verifies identity only. Release approval
is a separate decision. Stop if the fetch, revision or local checks
fail. Preserve existing files for inspection. Do not paste credentials into commands.

```bash
(
  set -euo pipefail
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY
  umask 077
  dir="$HOME/trade-sync"
  branch=fix/55-pythonanywhere-backend
  url=https://github.com/vitrixLab/trade.git
  read -r -p 'Reviewed PR commit (40 hex characters): ' pin </dev/tty
  [[ "$pin" =~ ^[0-9a-f]{40}$ ]] || { echo 'STOP: invalid commit'; exit 1; }
  previous=none
  mode=initial
  if [[ ! -e "$dir" && ! -L "$dir" ]]; then
    tip=$(git ls-remote --exit-code "$url" "refs/heads/$branch")
    [[ "${tip%%[[:space:]]*}" = "$pin" ]] || { echo 'STOP: review branch tip'; exit 1; }
    git clone --no-checkout --depth 1 --single-branch --branch "$branch" "$url" "$dir"
    cd "$dir"
    test "$(git rev-parse HEAD)" = "$pin" || { echo 'STOP: review branch tip'; exit 1; }
    git checkout --no-overwrite-ignore "$branch"
  else
    test -d "$dir/.git" && test ! -L "$dir" && test ! -L "$dir/.git" || exit 1
    cd "$dir"
    test "$(git remote get-url origin)" = "$url"
    test "$(git symbolic-ref --short HEAD)" = "$branch"
    test "$(git rev-parse --abbrev-ref '@{u}')" = "origin/$branch"
    edits=$(git status --porcelain --untracked-files=all --ignored)
    test -z "$edits" || { echo 'STOP: preserve local files'; exit 1; }
    previous=$(git rev-parse --verify HEAD)
    mode=unchanged
    if [[ "$previous" != "$pin" ]]; then mode=fast-forward; fi
    git fetch --no-tags origin "refs/heads/$branch:refs/remotes/origin/$branch"
    test "$(git rev-parse "origin/$branch")" = "$pin" || { echo 'STOP: review branch tip'; exit 1; }
    git merge-base --is-ancestor HEAD "$pin"
    git merge --ff-only --no-overwrite-ignore "$pin"
  fi
  final=$(git rev-parse --verify HEAD)
  test "$final" = "$pin"
  test "$(git symbolic-ref --short HEAD)" = "$branch"
  test "$(git rev-parse --abbrev-ref '@{u}')" = "origin/$branch"
  test "$(git rev-parse --verify '@{u}')" = "$final"
  edits=$(git status --porcelain --untracked-files=all --ignored)
  test -z "$edits" || { echo 'STOP: checkout changed during sync'; exit 1; }
  printf 'sync=%s previous=%s final=%s upstream=origin/%s clean=yes\n' "$mode" "$previous" "$final" "$branch"
  python3.11 -I -B backend/pa_snapshot.py "$HOME/trade-data/market/latest.json"
)
```

The final command reads the expected snapshot using only the standard library.
Confirm the actual worker and collector paths independently. For a different
verified path, change only the snapshot argument. A failed diagnostic leaves
the staged checkout in place. Save the `sync=` line separately from the snapshot
result. Only `fast-forward` shows an existing checkout advancing. An `unchanged`
run demonstrates a repeat check at the same commit. See the
[initial console evidence](https://github.com/vitrixLab/trade/issues/55#issuecomment-7830017750).
Report the sync line, redacted summary or first error
on [the backend sync issue](https://github.com/vitrixLab/trade/issues/108).

The [retrieval-order review](https://github.com/vitrixLab/trade/issues/108#issuecomment-7829706975)
covers the [pinned publisher](https://github.com/vitrixLab/trade/blob/98c687bfb2ff2200516fe62b32e0bbb0663ab19d/backend/app/market_data.py#L108-L140).
A later attempt can retain an older observation. Compare retrieval times separately
from provider dates. A populated baseline means only a non-null field.
A zero exit code checks structure and timestamps. Check error and empty rows,
freshness, expected coverage and successive snapshots separately. This branch
does not include the [16-feed candidate](https://github.com/vitrixLab/trade/pull/107).
No reload, migration or collector is required for this check.

## Compare the existing installation without deploying

Run the status check and then the sync block above to the same independently
reviewed full SHA before using this separate compare block for the
[operator inventory](https://github.com/vitrixLab/trade/issues/55#issuecomment-7830210375).
Enter the same SHA. Run from the operator's own account with no Git directory or
worktree overrides. The script reads the committed version of the inventory tool
and the candidate runtime file blobs from the pinned Git tree, not from the
`~/trade-sync` working files, and requires `~/trade-sync` HEAD to equal the pin.
It compares those blobs byte for byte against the `~/trade` runtime files. It does
not import the application, fetch changes, print remote URLs or start a worker.
A match is not release approval.

```bash
(
  set -euo pipefail
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY
  dir="$HOME/trade-sync"
  test -d "$dir/.git" && test ! -L "$dir" && test ! -L "$dir/.git" || exit 1
  cd "$dir"
  read -r -p 'Reviewed staging SHA: ' pin </dev/tty
  [[ "$pin" =~ ^[0-9a-f]{40}$ ]] || exit 1
  test "$(git rev-parse --verify HEAD)" = "$pin"
  git show "$pin:backend/pa_inventory.py" | python3.11 -I -B - "$pin"
)
```

The [Git comparison](../../backend/pa_inventory.py) covers `backend/app`,
`backend/pa_site.py` and `backend/requirements-pythonanywhere.txt`.
The comparison checks these runtime files byte for byte. It counts extra app
entries without reading their contents for comparison and skips only `__pycache__` directories. Standalone bytecode counts as extra.
Tests, diagnostic tools, service files, settings and the virtual environment
outside the app package are outside the comparison. Git status covers each
detected repository separately and excludes ignored files. The branch and
origin flags describe the staging target. A different live branch is possible.
An unexpected enclosing Git worktree outside the managed paths stops the check
with exit 2.

Exit 0 means matching runtime contents only. Exit 1 from the tool indicates
drift. Exit 2 means the tool could not complete the check. Preserve both trees
on any discrepancy. Share only the SHA, flags and counts after reviewing them.
Even identical files cannot identify the commit or prove what the worker loaded.
Verify the registered ASGI paths privately with exact case before any rollout.

## Install the API

Only proceed for an approved deployment on a confirmed account with an available ASGI slot. Check both `pa webapp list` and `pa website get`. Preserve any existing WSGI site. Use a separate release checkout at `~/trade` and record the full approved main commit from the successful CI run. Never point the worker at the development checkout.

1. For a new installation, set `RELEASE_SHA` to that full commit. Stop if `~/trade` already exists. Run each installation step only after the previous one succeeds.

   ```bash
   (
     set -eu
     unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY
     : "${RELEASE_SHA:?Set the approved main commit first}"
     test ! -e "$HOME/trade"
     git clone --single-branch --branch main https://github.com/vitrixLab/trade.git "$HOME/trade"
     cd "$HOME/trade"
     git merge-base --is-ancestor "$RELEASE_SHA" origin/main
     git switch --detach "$RELEASE_SHA"
     test "$(git rev-parse HEAD)" = "$RELEASE_SHA"
     cd backend
     python3.11 -m venv .venv
     .venv/bin/python -m pip install --no-cache-dir -r requirements-pythonanywhere.txt
     .venv/bin/python -m pip check
   )
   ```

2. Set the domain for your account. US accounts use `$USER.pythonanywhere.com` and EU accounts use `$USER.eu.pythonanywhere.com`. Initialize the state directory with your assigned domain.

   ```bash
   cd "$HOME/trade/backend"
   trade_domain="$USER.pythonanywhere.com"  # EU: "$USER.eu.pythonanywhere.com"
   .venv/bin/python pa_site.py init "$trade_domain"
   ```

   Initialization generates a private signing key in `~/trade-data/.env`, restricts accepted hosts to the chosen domain, and creates the `research_records` table in `~/trade-data/research.sqlite`. It runs one market collection if the configured snapshot is missing or malformed. It prints the result for each feed on that run. Repeating initialization preserves the key, existing records and a valid snapshot. The same-origin Vercel proxy works with the generated empty CORS origin list. Back up the private configuration and an SQLite-consistent copy of the database before migrating or replacing the account.

3. Generate a PythonAnywhere API token in **Account → API Token**, then open a **fresh Bash console** so the `pa` CLI can authenticate. Set `trade_domain` again for your region. Check the Web page and `pa website get` for an existing site before allocating the free slot. Use the CLI for the ASGI app. [PythonAnywhere ASGI setup](https://help.pythonanywhere.com/pages/ASGICommandLine/)

   ```bash
   trade_domain="$USER.pythonanywhere.com"  # EU: "$USER.eu.pythonanywhere.com"
   command -v pa || python3.11 -m pip install --user --no-cache-dir pythonanywhere
   pa website get
   pa website create --domain "$trade_domain" --command "$HOME/trade/backend/.venv/bin/python $HOME/trade/backend/pa_site.py serve"
   pa website get --domain "$trade_domain"
   ```

   The launcher binds Uvicorn to the Unix socket supplied by PythonAnywhere in `DOMAIN_SOCKET`. For subsequent approved releases, verify dependencies and schema compatibility separately. For an existing SQLite installation, follow the [backup and migration sequence](#enable-google-sign-in-and-onboarding) below before reloading. Use the registered domain. The worker does not migrate the schema at startup. The detailed `get` output gives the server and error log paths.

## Collect market observations

Run one collection from Bash. The launcher reads the same `MARKET_DATA_DIR` as the API, stores the observations database there and atomically publishes `latest.json`. The default location is `~/trade-data/market`.

```bash
cd "$HOME/trade/backend"
.venv/bin/python pa_site.py collect
```

Check each symbol's returned status. The command exits with status 1 if any feed is empty or fails. A missing, unreadable or malformed snapshot gives HTTP 503. A published snapshot can have a failed retrieval or an earlier observation for an individual feed. Its source date and last attempt show what is current. New free accounts require another manual run to refresh this file on the host. If five-minute collection is required, run the collector on a separate scheduled host and arrange delivery of its completed snapshot, or use the documented VPS deployment. The Vercel market tickers refresh independently.

## Connect and verify

The deployed hostname is `vitrixlab.pythonanywhere.com`. On 3 December 2026 (Manila), its public health endpoint returned HTTP 200 for version `1.0.0` with research mode enabled and autonomous execution disabled. [Backend health](https://vitrixlab.pythonanywhere.com/api/v1/health) · [Deployed API schema](https://vitrixlab.pythonanywhere.com/api/v1/openapi.json)

Run these checks against your assigned hostname. The expected statuses are 200 for health, 401 for positions without a researcher credential, and 200 for a published collection.

```bash
curl -fsS "https://$trade_domain/api/v1/health"
curl -sS -o /dev/null -w '%{http_code}\n' "https://$trade_domain/api/v1/positions"
curl -fsS "https://$trade_domain/api/v1/market/collection"
```

Vercel builds default to `https://vitrixlab.pythonanywhere.com`. For another backend, set `BACKEND_ORIGIN` to its HTTPS origin in the target environment and redeploy. Check `/api/v1/health`, `/api/v1/positions` and `/api/market/collection` through the Vercel preview before promoting it. The private endpoints require a signed researcher credential. [Frontend deployment](../vercel/deployment-report.md)

## Enable Google sign-in and onboarding

The deployed app uses a Google Identity Services button on Vercel. FastAPI issues a one-time challenge, verifies the signed Google ID token and creates the application's HttpOnly session. The steps below update the existing `vitrixlab` PythonAnywhere site. For a new account, complete **Install the API** first. [Google token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)

1. **Create the Google web client.** Open Google Auth Platform. Set the app name and support email under **Branding** and choose **External** under **Audience** for personal Gmail accounts. You can add your Gmail address under **Test users** during rollout. Under **Clients**, create or select a **Web application** and add exactly `https://trade-coral-ten.vercel.app` under **Authorized JavaScript origins**. Leave **Authorized redirect URIs** empty for this flow. Copy the public **Client ID** ending in `.apps.googleusercontent.com`. The browser callback uses the client ID alone. [Google client setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

2. **Verify the release checkout.** Confirm the registered ASGI command uses `~/trade/backend/pa_site.py serve`. Stop if the location is unmanaged, dirty or points to another repository. Preserve any older installation for a separately approved migration. Record the running revision, virtual environment and effective database. Back up settings and the actual SQLite file privately and verify restore on a copy. Set `RELEASE_SHA` to the full approved main commit and `SQLITE_FILE` to the confirmed absolute database path. Stop writes before updating.

   ```bash
   (
     set -eu
     unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY
     umask 077
     : "${RELEASE_SHA:?Set approved main commit}" "${SQLITE_FILE:?Set verified SQLite path}"
     cd "$HOME/trade"
     test -d .git
     test -f "$SQLITE_FILE"
     test "$(git remote get-url origin)" = https://github.com/vitrixLab/trade.git
     edits=$(git status --porcelain)
     test -z "$edits"
     git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
     git merge-base --is-ancestor "$RELEASE_SHA" origin/main
     git merge-base --is-ancestor HEAD "$RELEASE_SHA"
     backup_dir=$(mktemp -d "$HOME/trade-data/backup-google-XXXXXXXX")
     git rev-parse HEAD > "$backup_dir/previous-commit"
     cp -p "$HOME/trade-data/.env" "$backup_dir/.env"
     sqlite3 -readonly "$SQLITE_FILE" ".backup '$backup_dir/research.sqlite'"
     test "$(sqlite3 -readonly "$backup_dir/research.sqlite" 'PRAGMA integrity_check')" = ok
     git switch --detach --no-overwrite-ignore "$RELEASE_SHA"
     test "$(git rev-parse HEAD)" = "$RELEASE_SHA"
     cd backend
     .venv/bin/python -m pip install --no-cache-dir -r requirements-pythonanywhere.txt
     .venv/bin/python -m pip check
   )
   ```

   If checks fail, stop before reload. For rollback, keep writes paused, switch the release checkout back to the recorded commit, restore the previous environment and settings, and restore the verified database backup if migration requires it. Reload the confirmed ASGI site and recheck health and authentication before resuming writes.

3. **Configure the backend.** Run `nano ~/trade-data/.env`. Add or update the following entries once, replacing the client ID with the one you copied. Keep the generated `SECRET_KEY`, database path, allowed hosts and market settings. The launcher reads this file from `~/trade-data`. Vercel gets the public client ID from the backend's challenge response.

   ```dotenv
   GOOGLE_CLIENT_ID=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
   AUTH_FRONTEND_ORIGIN=https://trade-coral-ten.vercel.app
   CORS_ORIGINS=["https://trade-coral-ten.vercel.app"]
   ```

4. **Migrate the confirmed SQLite database and reload after approval.** Run these from the PythonAnywhere Bash console. In Vercel, the production frontend defaults to this backend. If you set `BACKEND_ORIGIN` explicitly, use `https://vitrixlab.pythonanywhere.com` and redeploy Vercel after changing that setting. [PythonAnywhere ASGI reload](https://help.pythonanywhere.com/pages/ASGICommandLine/#reloading) · [Frontend configuration](../../frontend/docs/GOOGLE_SIGN_IN.md)

   Keep writes paused. Proceed only after step 2 succeeded, the backup is verified
   and the migration has passed a rehearsal on a disposable copy. Confirm the
   worker and console settings still target the same absolute SQLite path.
   The migration command checks the existing file and calls the transactional
   schema initializer without generating settings or collecting market data.
   On failure, stop and follow step 2 rollback guidance. Never run this during staging.

   ```bash
   (
     set -eu
     unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY
     cd "$HOME/trade/backend"
     test "$(git rev-parse HEAD)" = "${RELEASE_SHA:?Confirm approved release}"
     .venv/bin/python pa_site.py migrate --sqlite-file "${SQLITE_FILE:?Confirm backed-up database}"
     pa website reload --domain vitrixlab.pythonanywhere.com
   )
   ```

5. **Verify configuration, then sign in.** Both methods requests should return `{"google":true,"test_admin":false}`. The challenge through Vercel should return HTTP 200. Open the login page, choose your Gmail account, complete the display name and workspace name, then sign out and sign back in. The same workspace should reopen. [Production login](https://trade-coral-ten.vercel.app/login)

   ```bash
   curl -fsS https://vitrixlab.pythonanywhere.com/api/v1/auth/methods
   curl -fsS https://trade-coral-ten.vercel.app/api/v1/auth/methods
   curl -sS -o /dev/null -w 'Challenge HTTP %{http_code}\n' -X POST \
     -H 'Origin: https://trade-coral-ten.vercel.app' \
     https://trade-coral-ten.vercel.app/api/v1/auth/google/challenge
   ```

| What you see | What to check |
| --- | --- |
| PythonAnywhere returns 404 for `/auth/methods` under `/api/v1` | Check the ASGI command and release checkout path, then reload the worker. If only Vercel returns 404, check its production `BACKEND_ORIGIN` and redeploy. |
| The methods endpoint returns `"google":false` | Check the client ID in `~/trade-data/.env` and reload PythonAnywhere. |
| Challenge returns 403, or Google reports an origin mismatch | Match the browser origin, `AUTH_FRONTEND_ORIGIN` and the Google client's authorized JavaScript origin exactly. Use the canonical Vercel URL with no trailing slash in either setting. |
| Login returns 503 with “Google verification is temporarily unavailable” | From PythonAnywhere Bash, run `curl -fsS -o /dev/null -w '%{http_code}\n' https://www.googleapis.com/oauth2/v3/certs`. Expect 200. This is the signing-key endpoint the API needs on the free account. [PythonAnywhere outbound allowlist](https://www.pythonanywhere.com/whitelist/) |

### Public and signed-in navigation

Visitors can open Overview, Review demo, AI research and Sign in. A verified Google user can open Account. Completing onboarding also unlocks the Transaction plans and Portfolio briefs. Opening a protected URL while signed out resumes that page after login and setup. FastAPI verifies the browser session for protected page requests and continues to authorize researcher APIs separately. Workspace memberships determine which workspaces appear in Account.

### Local test account

For a local preview, start the API on loopback with `ENVIRONMENT=development`, `LOCAL_TEST_ADMIN_PASSWORD=admin`, and `AUTH_FRONTEND_ORIGIN` set to the local frontend origin. Open `/login` and enter `admin` for both username and password. The first sign-in creates the **Admin test workspace** and its owner membership. Subsequent sign-ins reuse that workspace. Unset the password and restart the API to disable the local login and its sessions. Hosted deployments use Google sign-in.

_AI edit by OpenAI Codex (GPT-6), 2026-12-18. PythonAnywhere staging sync, snapshot checks and existing-site update guidance. Tested with local Git and SQLite fixtures. Live deployment and rollback remain unverified._
