# Evidence and approved paper trading

[Issue #129](https://github.com/vitrixLab/trade/issues/129) · [Parent #121](https://github.com/vitrixLab/trade/issues/121) · [Chart work #128](https://github.com/vitrixLab/trade/pull/128) · [AAP 1.2.2](../AAP_V1.2.2.md)

## EP-01 · Evidence and terms
Keep the pair picker and market links on the left, chart in the center and paper ticket in the right rail. Stack for mobile. Provide an internal link to paper rules and market attribution. Move extended chart explanations into Terms, preserve required provider credits and the keyboard bypass. Keep static controls immediately available. Use trade-scallops for amounts.

## EP-02 · Analysis and approval
An owner or analyst proposes an analysis with one instrument, quantity, illustrative USD price, action and optional limit. Submit it to the existing workspace queue. A separate reviewer decides. Only the submitting workspace member can simulate the approved version. Lock signed-out, missing, pending, rejected, expired, mismatched and superseded requests. Neither browser demo decisions nor AI output grant permission. Use a 24-hour pilot window from submission. Ask the user to submit a new analysis after expiry.

## EP-03 · Ticket and replay
Preview the approved terms before confirmation. Simulate a buy at the supplied example price. A limit bid fills only at or below the limit during this single snapshot. No resting order remains. Show USD cost and a 0.10% example fee. Each independent exercise has a $10,000 hypothetical cap including fees. Reject invalid quantities, oversize scenarios and duplicate events. No shared cash or portfolio balance is implied. Preserve the plan, evidence edition, reviewer, decision and replay event.

## EP-04 · Bot provision
Permit a reviewed price threshold and capped quantity to be recorded as an inactive bot draft. No scheduler, tokens, exchange connection or background activity. Before a future paper runner, separately review stop-loss, take-profit, daily loss and frequency limits, kill switch, expiry, execution logs and transitions through draft, review, ready, running, paused and stopped. Approval of a draft cannot activate a runner.

## EP-05 · Architecture and roadmap
The Next.js same-origin API proxy forwards to FastAPI. Use existing workspace sessions, roles, immutable plans, decisions and audit events. Revalidate on the server for every confirmation. Never accept a client approval flag. Keep personal data out of caches.

| Phase | Deliverable | Priority |
| --- | --- | --- |
| 1–3 | Links, terms, ticket and server approval gate | P0 |
| 4 | Single snapshot replay, then durable accounts, positions and reserved funds | P1 |
| 5 | Order journal, realized and unrealized P&L, allocation presets and dashboard | P1 |
| 6 | Independently reviewed paper bot engine | P1 |
| 7 | Security, accessibility and closed beta sign-off | P0 before release |
| 8 | Separate live trading feasibility and compliance review | Out of scope |

Future persistence may include paper_accounts, paper_orders, paper_positions, trading_bots, bot_runs and risk_limits. Reuse workspace approvals and execution audit history where appropriate. Never treat simulations as orders or balances.

## EP-06 · Acceptance and handoff
Test both evidence routes and all pair bindings. Verify keyboard and narrow-screen access, guest lock, distinct reviewer, workspace isolation, changed inputs, expiry, invalid values, duplicate confirmation, buy, crossed and unfilled bids, inert bot and unavailable backend. Record actual checks separately. Human review and closed beta approval are pending. No production deployment is authorized by this plan.

## Annotation
OpenAI Codex, GPT-6, Codex CLI 0.172.0. The revision below identifies the baseline for this plan. Use commit permalinks for the plan and implementation evidence.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "EP-PLAN-129",
  "title": "Evidence and approved paper trading",
  "description": "Requirements EP-01 through EP-06 for the paper-only pilot.",
  "type": "work_package",
  "lifecycle_status": "DRAFT",
  "claim_status": "PLANNED",
  "revision": "3ac3df28082e0f9a47c8514f67b1ec2dea4dea38",
  "source": {"reference":"https://github.com/vitrixLab/trade/issues/129","authority":"ORIGINATING","persistence_class":"P3"},
  "relationships": [{"type":"references","target_id":"https://github.com/vitrixLab/trade/issues/121"},{"type":"references","target_id":"https://github.com/vitrixLab/trade/pull/128"}],
  "conformance_level": "L1",
  "updated_at": "2026-12-24T16:19:00Z"
}
```
