# Practice order receipts

The chart exercise records simulation events only. It never calls a broker. The workspace approval API has its own record lifecycle.

## Storage and recovery

IndexedDB is authoritative for these local examples. At the same site, guests and demo users have separate browser-profile journals. Individual journals are scoped to the current login session. People sharing a browser profile can inspect its local data. Clearing site data removes the journal. Private browsing and browser storage eviction can also remove it. Download a receipt to keep a separate copy.

1. Reserve an order UUID and record a requested event in one transaction. Repeating the same command returns the existing reservation. A different payload using that UUID fails.
2. Settle pending requests in sequence under a serialized read/write transaction. Commit the receipt, final event and optional delivery queue together. The order history is the position ledger. A stale position revision emits a compensating conflict event with no fill or fee. Failed validation records a rejection. A missed limit or inactive bot draft has no execution or fee.
3. Resume unfinished reservations at startup. If reservation fails before commit, Retry recording reuses the command ID only while that pair stays mounted. Changing pairs, leaving or reloading discards an uncommitted attempt. A committed reservation survives these actions and resumes on the next journal load. Check the receipt before submitting again. A closed position cannot close a second time. Each deliberate new demo order has its own ID.
4. Copy queued events to local SQLite when configured. Lost responses retry with the same journal and event IDs. Only an acknowledged event leaves the queue. Delivery failure never reverses a local fill. A rejected event holds subsequent events for that position until reconciliation. Unrelated positions can sync. The opening reservation fixes mirror eligibility across retries and restarts. Older browser-only records are never automatically exported.

Prices and quantities are decimal strings. Gross, fee and net amounts in storage are integer cents encoded as strings. The close references its opening order ID. Times in receipts use the browser clock in UTC. Form edits, malformed fields blocked before submission, and unsent orders are not orders. Positions created by older in-memory builds cannot be recovered automatically.

## Changing an exit plan

Open a practice position and select **Edit plan**. Target, stop and notes are optional. When both prices are supplied, the stop must be lower than the target. Saving creates a revision linked to the opening receipt. A second tab must reload the latest revision before overwriting it. **Use target** copies the price for manual review. Neither target nor stop triggers an order. Closing preserves the revisions in practice history and prevents further edits.

The browser stores notes with the plan. Guest and demo notes can be viewed by other people using the same browser profile. The optional local mirror stores only identifiers, symbol, time and prices in `practice_plan_events`. Each revision links to its predecessor.

## Optional SQLite mirror

Use Node 22.13+ and set `PRACTICE_RECEIPTS_DB` before starting the frontend to a dedicated absolute SQLite file path in an existing private directory. Bind the development server to loopback. Keep this file outside the web root and source control. Hosted Vercel and Netlify builds disable the mirror.

The `practice_events` table stores browser-reported simulation events and server receipt times. It is a QA audit copy, not an account balance or recovery service. Browser clearing does not remove SQLite entries. A read-only aggregate check follows.

```sql
SELECT json_extract(payload, '$.stage') AS stage, count(*) AS events
FROM practice_events
GROUP BY stage;
```
