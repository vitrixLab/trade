# Demo plan for AI research and simulated orders

The local simulation runs with synthetic data. The optional OpenRouter adapter has mock HTTP coverage. Live account verification remains pending. The owner approved the four local demo phases. No exchange connection, live wallet, order signing, transfer permission or funded execution. The defaults below are proposals. Use a separate simulation ledger for each individual. Shared sample sessions see fixtures only.

## Interactive paper desk

Run `python paper_desk.py` from the backend with the project environment active.
Open [the local desk](http://127.0.0.1:18791/). This is a single simulated profile
for the computer user. Anyone with local access can open it. Never expose this
server through a tunnel or a public proxy. Its process-local cookie is separate
from the application login. Reload the page after a server restart.

1. The wallet starts with USD 10,000 and 0.020 BTC. Transactions and open orders
   persist in the ignored `build/paper-desk/simulation.sqlite` within this checkout.
2. Star a pair to put it first. Research ranks the simulated quotes independently
   by relative spread and displays the latest 20 runs. The chart uses the most
   recent points of a repeating synthetic price sequence.
3. Hourly runs are off initially. Start schedules the next run in one hour.
   The local server must be running. A restart preserves the schedule. Missed
   hours coalesce into one check and unchanged market steps are skipped. Pause
   prevents future checks. The research worker uses a local fixture exclusively.
4. Select a bid or ask and confirm a limit order. Bids reserve cash including
   fees, asks reserve settled units. Only one open order per side per pair is
   allowed. Advance market moves all simulated quotes one step. Crossing orders
   fill at the opposite quote, up to 0.010 units per side per step. Cancel
   releases any remainder. Wallet activity shows the latest 50 entries.
   Orders remain open until filled or cancelled. No autonomous orders are enabled.

### Observe public quotes

Select **Load quotes** to request the BTC/USD, ETH/USD and SOL/USD
[Coinbase Exchange level 1 books](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-book).
The three fixed public requests use no credentials. No network refresh occurs on
page load or during hourly replay. Direct HTTPS access is required.

The observation panel ranks the relative spread and applies the simulation's
fee, lot, cash, open order and holding rules to the observed prices. The figures
are independent passive order size illustrations. They do not promise available
depth or a fill. Each market shows its own source age. A missing or invalid book
rejects the batch. Old cards retain their original time on error. Sizes disappear
when a quote reaches 30 seconds or the displayed wallet revision changes.

Only the separate fictional price sequence drives the simulation chart, bot and
order fills. Refreshing the market panel cannot advance the sequence, trigger
inference or mutate orders. The quote API is bound to the local desk cookie and
requires the desk header. Refresh requests are limited to one per five seconds.

The scheduler reconciles abandoned offline fixture attempts after five minutes,
marks them interrupted and preserves quota usage. It leaves provider attempts
pending for manual review. Pausing while a run finishes prevents that run from
overwriting the paused schedule.

### Local data flow

```mermaid
flowchart LR
  W[Wallet events] --> B[Available cash and holdings]
  O[Open orders] --> B
  B --> Q[Bid and ask sizes]
  Q --> C[Confirm paper order]
  C --> O
  M[Manual market step] --> F[Cross and fill]
  O --> F
  F --> W
  F --> O
  O --> X[Cancel remainder]
  X --> B
  H[Hourly or manual research] --> R[Fixture ranking]
  Q --> R
  R --> L[SQLite audit history]
  L --> D[Local dashboard]
  B --> D
  QF[Manual public book refresh] --> QV[Validate three books and exchange timestamps]
  QV --> QR[Rank spread and estimate sizes]
  B --> QR
  QR --> D
```

Use `python -m unittest discover -s tests -p test_demo_book.py` for the desk tests.
The original simulation command below uses its own temporary wallet.

## Run the local demo

From `backend` with its Python environment active, run `python -m app.ai.paper_bot`.
Run `python -m unittest discover -s tests -p test_paper_bot.py` to check the integration.
No server, wallet connection, credentials or API quota are required. The command creates
a temporary SQLite ledger, reads the recorded attempt and removes the temporary directory.
A caller that supplies a dedicated SQLite path can reopen the ledger across runs.
Use synthetic data only. No application database migration is required.

The example has 100 USD in simulated cash. After reservations and the buffer, 70 USD
remains. ETH/USD is the owner's first preference. BTC/USD ranks first in the fixture
response because of its narrower relative spread. Both rows are alternatives using
the same funds. The example cannot submit, reserve or fill either order.

## Implementation dependencies

```mermaid
flowchart TD
  A[Simulated owner and grant check] --> B[Validate wallet and quotes]
  B --> C[Size independent bid and ask alternatives]
  C --> D[Public quote fields only]
  D --> E[Validate free model and request settings]
  E --> F[Reserve quota and write pending attempt]
  F --> G[Single offline model fixture]
  F --> Q[Opt-in manual adapter]
  Q --> R[Check budget, free pricing and context]
  R --> S[One constrained request]
  S --> H
  G --> H[Validate model, usage and shortlist]
  H --> I[Recheck access and finish audit]
  I --> J[Recheck freshness and show proposal]
  F --> K[Owner-scoped history]
  I --> K
  J --> L[Independent replay review]
  M[Provider privacy and price verification] --> N[Live research gate]
  O[Deployed grant and bot identity proof] --> N
  L --> N
  N --> P[Separate approval for paper execution]
```

| Component | Implemented boundary | Remaining dependency |
|---|---|---|
| `app/ai/paper_proposal.py` | Deterministic sizing, holdings, fee assets, minimums and quote skips | Trusted owner wallet and market feed |
| `app/ai/free_research.py` | Strict public request and shortlist validation | Verified live model, account budget and endpoint capabilities |
| `app/db/ai_audit.py` | Dedicated SQLite file, one attempt per request, rolling quotas and owner history | Retention, protected storage and recovery for abandoned pending attempts |
| `app/ai/paper_bot.py` | Synthetic authorization callback and mock transport only | Real grant-bound adapter and independent deployment verification |
| `tests/test_paper_bot.py` | Replay, isolation, refusal, concurrency and quota cases | Real service and browser verification |

The default command rejects all models except its named fixture. It makes no outbound
requests. The optional manual adapter is separate. Quotas apply only to workers sharing this ledger. Existing research APIs
remain separate and unchanged. No provider-wide logging or global quota is active.
Invalid responses are represented by status only. The stand-alone desk alone runs the opt-in hourly fixture timer and manual orders.
No win classifications are implemented. Confirm the win and target rules
before enabling any future execution.

### Manual adapter boundary

The internal `app.ai.free_provider.FreeProvider` accepts an operator-pinned
`:free` model and a server-side key. No existing route constructs it. Pass it as
`provider` to `run_tick` with the matching model, a verified session and a dedicated
private ledger. Never accept an authorization callback, provider or key from a browser.
The adapter is for manual synthetic research only. It refuses scheduled provider runs.
The default command and test suite never load a key.

A reservation covers the whole operation, including failed preflight checks. The
client checks the free request counter, model catalog, supported output limit and
context estimate. It requires zero published pricing, zero returned cost, the same
model ID and a valid assistant reply. Unknown values stop the request. Only public
quote fields enter the prompt. The ledger stores the planned request before preflight,
so a recorded attempt does not prove that a completion was sent. Key and catalog
responses are never recorded. HTTP 429 and 402 pause subsequent calls through the
same ledger. The adapter requires direct HTTPS and does not inherit proxy settings.
The AI host previously required a proxy for a different destination. Verify egress
to OpenRouter separately before enabling anything on that host.

Test locally with `python -m unittest discover -s tests -p test_free_provider.py`.
The [provider routing controls](https://openrouter.ai/docs/guides/routing/provider-selection)
request zero price ceilings, no fallback and zero data retention. A compatible endpoint
may be unavailable. No specific model or live provider account has been verified.

## 1. Budget the research calls

[OpenRouter limits](https://openrouter.ai/docs/api_reference/limits) list 20 free requests per minute and 50 per day below 10 lifetime purchased credits, or 1,000 per day at 10 or more. Verify the effective account counters with server-side GET /api/v1/key before enabling a schedule. Keep only numeric budget fields. Treat these as shared ceilings across bots, workers and manual research. Additional keys do not multiply capacity.

Start with one batched shortlist per hour across public market inputs, at most 24 scheduled attempts daily, reserve 16 for manual requests and leave 10 unused at the 50 tier. Personal inputs must never be batched across owners. Keep personal calls within the same budget using fair scheduling. Every retry consumes a reservation. A 31-pair scan every hour with one call per pair would use 744 calls daily before retries. Rank locally first. Skip unchanged snapshots. Never reuse an owner's private analysis for another owner.

Pin an approved free model ending in `:free` after checking current availability, terms, context window, JSON support, provider retention and zero input/output and request pricing. Disable paid fallbacks and paid tools. [openrouter/free](https://openrouter.ai/docs/guides/routing/routers/free-models-router) selects a variable model, so use it only for synthetic comparisons. Verify the actual model returned. Reject unsupported output and pause if pricing, availability or privacy requirements change. Do not assume a permanent free model or guaranteed capacity.

Use a shared transactional quota reservation before sending, with one active job per owner and snapshot. Disable automatic retries for scheduled jobs initially. On 429 respect Retry-After and the daily reset. On 402, unknown budget, timeout or invalid output record the result and skip the trade. No paid retry.

## 2. Record requests and responses safely

Current boundaries in backend/app are ai/openrouter.py (complete and _parse), core/config.py, db/research.py and api/v1/endpoints/ai_research.py. research_records stores selected application JSON. It cannot reconstruct every provider attempt. Current default limits are 120,000 input characters, 1,024 output tokens and one retry. The parser rejects bodies above 2,000,000 bytes after download. These are distinct from model token limits. Bound streaming reads before buffering and validate token counts against the selected model.

Add ai_calls for logical requests and ai_attempts for each outbound attempt in the AI database. Store immutable owner ID or public research scope, bot actor ID, operation, template version, request ID, attempt number, unique idempotency key, UTC times, market snapshot reference, requested and actual model, status, safe error category, latency, token counts, cost when reported and associated proposal ID. Link cache hits to the original result. Separate access by owner and check the current grant on every read. A renamed bot retains its original actor ID.

Before transmission, construct an allowlisted request and persist its exact sanitized messages, settings and model once. Reject unsafe or over-budget input before sending. Never capture API keys, authorization headers, cookies, account identifiers in prompts, database URLs, wallet addresses, full balances or provider debug traces. Use only public market data for the model. Keep wallet arithmetic local. Store all visible completion text and structured response fields after secret screening, plus the validated interpretation. Exclude hidden reasoning. For malformed, sensitive or oversize output, record a reason and byte count instead of unsafe raw content. Distinguish a missing response from a denial. Do not log raw exceptions.

Persist a pending attempt before network I/O. Complete it in a second transaction. Never keep a SQLite write lock during inference. If storage fails, stop the job. After a crash mark uncertain attempts unknown and reconcile before retry. Never infer a fill from a completed model call. Keep an append-only event trail for decisions, rejection, cancellation, reservation and fills. Use restricted database and backup permissions, encryption at rest and access auditing. [OpenRouter privacy](https://openrouter.ai/docs/guides/privacy/data-collection) and downstream retention are separate from local recording. Verify provider policies before sending any real user content.

At an assumed 16 KiB combined payload per attempt, 30 days at 50/day is 23.4 MiB and at 1,000/day is 468.8 MiB before indexes, WAL and backups. Measure actual byte percentiles, account disk quota and restore space first. Propose 30 days for sanitized message bodies with separately retained decision metadata under an approved policy. No deletion schedule is active. Manual account archival is independent of log retention.

## 3. Propose orders locally

1. Verify grant, automation opt-in, available budget, simulation mode and emergency stop. Load quote cash, base units, open orders, remaining reservations and recent fills from one owner ledger. Use decimal arithmetic. Reject missing balances or stale, crossed, zero or inconsistent quotes.
2. Start with BTC/USD as a replay fixture. For later multi-pair trials use the owner's ordered favorites, then eligible pairs by liquidity and spread with stable tie-breaking. Require fresh bid and ask, fee schedule, tick and lot sizes, minimum quantity and minimum value. Never treat an AI ranking as an execution instruction.
3. Display best bid, best ask, planned limit and available quantity separately. A passive buy rests at the bid. A passive sell rests at the ask. A marketable buy consumes asks and a marketable sell consumes bids. Simulate available depth and partial fills. A quote touching a resting limit alone does not prove a fill.
4. For quote-denominated proportional fees, spendable = max(0, settled cash minus reserved cash minus safety buffer). Buy budget = minimum of spendable, owner order cap and remaining pair exposure. Bid units = round down to lot size of budget divided by (buy limit times (1 + fee rate)). Include fixed fees separately if present. Ask units = round down to lot size of the minimum of requested units and unreserved settled units, reserving any base-denominated fees. Skip zero, below-minimum or unsupported fee cases. No shorts, borrowing or duplicate reservations.
5. Example with synthetic units only. Cash 100, reserved 20, buffer 10, cap 50, limit 10, fee 1%, lot 0.1 yields 4.9 units costing 49.49 including fees. Holdings 3.0 with 1.2 reserved allow at most 1.8 for sale with quote fees. No holdings means no ask.
6. Recheck authorization, balances, quote freshness and limits atomically before reserving simulation funds. Release reservations on cancel or expiry. Record fees per fill. Record the exit reason separately from net outcome. Keep fee-threshold behavior and win classification pending scope confirmation.

## 4. Rollout gates

- First test offline with synthetic prompts, deterministic prices and a fake provider. Verify no secret leakage, A/B/A ownership, manual revocation, quota races, retries, crashes, disk full and backup restoration.
- Next run read-only proposals after owner approval. Show available cash, locked funds, preferred pair, quantity calculation, source timestamps and skip reasons. No orders. Compare free models on identical public fixtures for schema validity, latency, availability and factual accuracy.
- Keep owner-confirmed paper orders separate from any future unattended paper automation. Require daily loss and exposure caps set by the owner, a pause switch, duplicate-order prevention, partial fills, cancellation and restart reconciliation. Test revocation during inference and zero holdings. Keep live trading outside this plan.
