# Research experiment manifests

Save one JSON manifest with each offline research run. Reuse the experiment ID across runs and assign a new run ID to each execution. Keep IDs case-sensitive and free of whitespace. Check run ID uniqueness in the run archive. The sample records a planned run for the existing USGOLD runner. [Schema](../schemas/research-experiment.schema.json) · [Synthetic replay example](../examples/research-experiment.sample.json) · [USGOLD runner](DIRECTIVE-002.md#run-the-offline-paper-example)

## Before running

- Pin the clean Git commit that contains the runner. Record the strategy ID, version and specification, effective parameters and sizing, and the benchmark or why one does not apply.
- Pin each dataset version and the SHA-256 of each exact input file. Record a path or stable artifact URI, the provider, and the entitlement or terms that allow the experiment and any sharing. Add the original `record_url` and the provider's `published_at` for the snapshot where available. Record the instrument IDs and how eligibility was determined at each decision.
- Record the inclusive earliest and latest observation timestamps in `observation_window`. The `event_time_cutoff` is the latest event time eligible for selection. The `availability_cutoff` is the latest time a selected vintage could have become available to the researcher before a decision. The `retrieved_at` time records when this copy was acquired and can be later than the cutoff. Preserve the observation and availability timestamps for individual records in the pinned inputs when they differ. Use `null` for unknown or inapplicable retrieval or availability timestamps and explain why in `notes`. Where cutoffs vary by decision, pin the cutoff data or rule in `execution.settings`.
- For walk-forward evaluation, list folds in test-start order. Compare their timestamps in UTC. Each window is half-open, with an inclusive start and exclusive end. Check that `start < end` and train precedes validation and test without overlap within each fold. Fit features, preprocessing and models on the permitted training data. Freeze the selected configuration before evaluating the test window. Check that each decision uses only the vintages and instruments eligible at that time. Use `null` when a fold has no validation phase. Use an empty `splits` array for a replay with no fitting or holdout.
- Record the exact runner arguments, working directory, effective settings or a reference to a hashed configuration input, platform, and resolved runtime and dependency versions. Capture toolchain, time-zone data, or a locked environment reference in the settings where they affect the output. Record an integer seed for stochastic runs and `null` for deterministic runs. Record fill timing and each cost assumption, including why any cost does not apply.

## After running

- A `planned` run can list intended output paths. After execution, record start and finish timestamps and mark the run `succeeded` or `failed`. Save the result and any logs needed to interpret it. Record the SHA-256 of every retained output. For failures, record the reason and use an empty `outputs` array if there are no retained artifacts. Use repository-relative paths for local files and stable URIs for archived artifacts.
- Record metrics and units, or point to their definition in a hashed output report. For the Issue #2 walk-forward studies, include trade count, turnover, gross and net P&L, costs, and drawdown.
- Record the reviewer and evidence when review is complete. Keep the reviewer null and evidence empty while the review is pending. Name the checks performed and link their results. A reviewer can verify input hashes, rerun the command, and compare output bytes or compare documented metrics with explicit tolerances. Check point-in-time revision availability and historical eligibility separately using dated source evidence.

## Validation

The backend integration suite validates the sample against Draft 2020-12 with the same local timestamp definition used by the market-bar schema. To run the focused tests from the repository root, use the installed backend dependencies.

```sh
python -m unittest discover -s backend/tests -p test_research_experiment_manifest.py -v
```

For new manifests, use a Draft 2020-12 validator with RFC 3339 and URI format checks enabled. Register `schemas/common.schema.json` locally under its declared `$id` before validating. The schema also checks for an absolute source URI scheme when a validator lacks URI format support. Verify the recorded hashes against the exact bytes passed to the runner. The fixture test compares the sample against the repository's LF form. For exact-byte verification, read the blobs from the declared Git revision or check out the fixtures with LF line endings.

## Evidence limits

The schema checks structure, field formats, and required metadata. Review chronological ordering, data availability, entitlements, eligibility and run ID uniqueness against the source records and run archive. Historical point-in-time integrity and survivorship-bias checks need dated vintages and historical eligibility evidence, including delistings. Independent reproduction of historical strategy results needs a separate rerun and recorded comparison. The sample provides synthetic inputs for exercising the contract.

Recorded output hashes can confirm byte equality when compared with retained files. Establishing that the runner generated those outputs from the declared inputs requires separate execution evidence. The hashes and source references provide only the integrity and provenance evidence that a reviewer actually checks. Cryptographic authorship and chain-of-custody attestations are outside this contract. The first baseline walk-forward result still depends on dated point-in-time data, a frozen strategy specification and accepted full-order cost regressions. [Issue #2](https://github.com/vitrixLab/trade/issues/2)
