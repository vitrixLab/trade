# Batch 2 · Data, access and deployment

**QA v2 [6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) · 26 December 2026 UTC · Local evidence under [#135](https://github.com/vitrixLab/trade/issues/135)**

| Assignment | Observation | Proposed next step |
|---|---|---|
| [A04 · API and storage](a04/README.md) | 29 tests passed. Retried and read SQLite timestamps lost the UTC designation. A sample violated its schema. Two synthetic legacy schemas exposed missing invitation uniqueness and silent loss of conflicting hashes. | Exercise rollback and conflicting records before any migration. Preserve explicit UTC offsets across retries and reads. |
| [A05 · Authorization](a05/README.md) | 55 tests passed. The original fixtures left two populated workspaces and self-review after a role change untested. | Keep the [role matrix](a05/role-matrix.csv). [A12](../batch4/a12/README.md) later exercised a distinct workspace, revoked membership and a changed role in SQLite. PostgreSQL and concurrent revocation remain pending. |
| [A06 · Delivery procedures](a06/README.md) | The synthetic backup restored. Reapplying the documented Git update from detached HEAD failed with exit 128 because the branch still existed. | Rehearse the existing-branch path against a reviewed tip on a disposable clone. Keep the two PythonAnywhere accounts separate. |

These suites overlap. Source-specific counts in the reports cannot be added to calculate distinct tests or deliveries. The reports apply to the pinned QA product. No hosted service was reconfigured. Route recovery items through [#132](https://github.com/vitrixLab/trade/issues/132) and preserve [PR #133](https://github.com/vitrixLab/trade/pull/133) as a separate change. Source assignees still need to confirm accountability, backups and independent acceptance.
