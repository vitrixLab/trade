# Batch 4 · Calculations, AI and paper decisions

[QA v2 6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) · 26 December 2026 UTC. The coordinator replayed all five portable probes on 27 December using the unchanged QA product. Commands are in each assignment. Run them in isolated processes with the pinned source and installed dependencies. Some assertions intentionally reproduce defects.

| Assignment | What needs review |
|---|---|
| [A10 · Financial arithmetic](a10/README.md) | The fee grid and standard scenarios passed. USGOLD accepted an observation 100 ns beyond a decision. A custom negative spread led to negative fees. Restore missing research tests before accepting the recovery claim. |
| [A11 · BFF and generation](a11/README.md) | Three simultaneous cold-cache trials each made two identical mock provider calls. The remounted tab lost a report. Reject incomplete upstream responses. Review the handling of a synthetic contact marker retained across chat turns. |
| [A12 · Paper exercise](a12/README.md) | Two-workspace denial, role changes, expiry and 16 instrument definitions passed locally. An unrelated plan could hide an approved exercise. A changed endpoint produced inconsistent provenance for the same retrieval. |

The [browser register](../batch3/browser.csv) adds a seeded paper bid replay. The [browser observations](../batch3/README.md#reproduce-the-observations) independently confirm market-history loss. The market test involved two explicit confirmations. The backend simulation race involved two concurrent cold-cache calls. Treat these as separate cases. Neither result establishes an actual charge. All inputs were fixtures. No live order, deployment or provider generation was requested.
