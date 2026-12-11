# Research experiment manifests

Save one JSON manifest with each offline research run. Reuse the experiment ID across runs and assign a new run ID to each execution. Start from the [schema](../schemas/research-experiment.schema.json) and [synthetic replay example](../examples/research-experiment.sample.json). The sample uses the [existing USGOLD runner](DIRECTIVE-002.md#run-the-offline-paper-example) and records a planned run.

## Before running

- Pin the clean Git commit that contains the runner. Record the strategy ID, version and specification, effective parameters and sizing, and the benchmark or why one does not apply.
- Pin each dataset version and the SHA-256 of each exact input file. Record a path or stable artifact URI, the provider, and the entitlement or terms that allow the experiment and any sharing. Record the instrument IDs and how eligibility was determined at each decision.
- Record the earliest and latest observation timestamps, the event-time cutoff, the retrieval time, and the availability cutoff for the selected vintage. Event time describes when the observation occurred. Retrieval time describes when the snapshot was acquired. Availability time describes when a vintage was available to the experiment. Use `null` for unknown or inapplicable retrieval or availability timestamps and explain why in `notes`. Where cutoffs vary by decision, pin the cutoff data or rule in `execution.settings`.
- For walk-forward evaluation, list folds in test-start order. Each window is UTC and half-open, with an inclusive start and exclusive end. Check that `start < end` and train precedes validation and test without overlap within each fold. Use `null` when a fold has no validation phase. Use an empty `splits` array for a replay with no fitting or holdout.
- Record the exact runner arguments, working directory, effective settings or a reference to a hashed configuration input, platform, runtime and dependency versions. Capture toolchain, time-zone data, or a locked environment reference in the settings where they affect the output. Record an integer seed for stochastic runs and `null` for deterministic runs. Record fill timing and each cost assumption, including why any cost does not apply.

## After running

- Record start and finish timestamps and mark the run `succeeded` or `failed`. Save the result and any logs needed to interpret it. Record output paths and hashes for a successful run. For failures, record the reason and any retained diagnostics. Use repository-relative paths for local files and stable URIs for archived artifacts.
- Record metrics and units, or point to their definition in a hashed output report. For the Issue #2 walk-forward studies, include trade count, turnover, gross and net P&L, costs, and drawdown.
- Record the reviewer and evidence when review is complete. Name the checks performed and link their results. A reviewer can verify input hashes, rerun the command, and compare output bytes or compare documented metrics with explicit tolerances. Check point-in-time revision availability and historical eligibility separately using dated source evidence.

## Validation

The backend integration suite validates the sample against Draft 2020-12 with the same local timestamp definition used by the market-bar schema. To run the focused tests from the repository root, use the installed backend dependencies.

```sh
python -m unittest discover -s backend/tests -p test_research_experiment_manifest.py -v
```

For new manifests, use a Draft 2020-12 validator with RFC 3339 format checks enabled. Register `schemas/common.schema.json` locally under its declared `$id` before validating. Use the recorded byte hashes to verify files separately. The sample hashes the Git fixture bytes with LF line endings. Configure checkout line endings accordingly to reproduce those hashes.

The schema checks structure, timestamp formats and required evidence fields. Review window ordering, data availability, entitlements, leakage and output agreement against the actual inputs and runner. The sample uses synthetic data and carries no historical or performance evidence. Issue #2's first baseline walk-forward result still depends on dated point-in-time data, a frozen strategy specification and accepted full-order cost regressions. [Issue #2](https://github.com/vitrixLab/trade/issues/2)
