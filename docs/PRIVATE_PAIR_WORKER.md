# Private synthetic pair worker

The local FastAPI path exercises authorized statistical model execution. The #50 browser
preview remains a separate synthetic control. Its recorded trace has no model inference.
Use the fixture and pinned reader checkout in [the reproduction guide](../frontend/docs/WORKER_RUNS.md).
The worker verifies the manifest, trace, reader, decision, receipt and archive before
fitting BTCUSD on ETHUSD with an intercept on three matching events. The divergent
archive must fail. This small synthetic fit is for testing the pipeline only.

Run the storage initializer for a disposable database. A trusted operator must provision
a pair_worker_grants row per workspace and user. Missing grants deny access.
Enable only for active owners or analysts with rights to these synthetic fixtures.
Set can_export separately. Revocation and tier downgrade must disable the grant
or its export flag. No billing synchronization or external model service is configured.

1. Use a signed-in session and the configured frontend Origin to POST
   /api/v1/workspaces/{workspace_id}/pair-runs with a request_key and fixture
   synthetic-pair-success or synthetic-replay-failure. Reuse the key for network retries.
   Conflicting inputs return 409. Each user may have eight queued or running jobs per workspace.
   Further submissions return 429 until a slot opens. Retrying an existing key still works.
2. With both replay environment variables and the same database configured,
   run `python -m app.private_runs` from backend once per polling cycle.
   Each invocation claims at most one row. A 90-second lease permits crash recovery.
   Renewal and completion acquire the database write lock before checking expiry.
   SQLite reserves the writer only for the short database operation. Replay runs outside that lock.
   The worker renews every 30 seconds. Only the current unexpired attempt can publish results.
   Unexpected replay failures return `WORKER_ERROR` and leave details in the worker log.
   Transient failures permit three attempts. Invalid evidence fails permanently.
3. GET the same path suffixed with /{job_id} for status and result. Append /evidence
   to download the source hashes, cutoffs and observed rows after success.
   Only the submitting member can read a job. Grants are checked again at worker
   start, completion, read and export. The job and input snapshot persist in SQL
   until operator cleanup. Production retention and identity integration remain open.

Run `python -m pytest backend/tests/test_workspace_plans.py -k pair_job` with
backend on PYTHONPATH and both replay variables set. Only the pinned replay test
requires the external fixture. The worker produces no order or approval.
