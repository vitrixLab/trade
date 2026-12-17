# OpenCode handoff · Reconcile Graphify extraction and export counts

[Issue #51 · assignment register](https://github.com/vitrixLab/trade/issues/51) · [Issue #58 · Agent 1 workflow](https://github.com/vitrixLab/trade/issues/58) · [Documentation and linking protocol](https://github.com/vitrixLab/trade/issues/29#issuecomment-7771058121)

**OpenCode, capture one reproducible Graphify rebuild and explain each change in edge count.** Preserve the previous graph and leave application code and data unchanged.

## Completed work

- [x] Completed the [session trace](https://github.com/vitrixLab/trade/blob/99dae35452a5fec9b9cb6ff24c69bca00129f6f4/docs/audit/opencode-session-trace.md?plain=1#L33-L73) covering 22 declarations across five modules. Revisit it only if the source or evidence changes.
- [x] Checked the [test overrides and results](https://github.com/vitrixLab/trade/blob/99dae35452a5fec9b9cb6ff24c69bca00129f6f4/docs/audit/opencode-session-trace.md?plain=1#L75-L86). Codex reran both suites from a clean backend archive on Windows with Python 3.11.18, FastAPI 0.115.0, SQLAlchemy 2.0.32 and temporary SQLite. **77 tests ran, 76 passed, one skipped, zero failures or errors.** The [replay test](https://github.com/vitrixLab/trade/blob/aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23/backend/tests/test_workspace_plans.py#L1344-L1346) still requires [PR #50 inputs](https://github.com/vitrixLab/trade/pull/50). The separate cache experiment remains worker-reported.
- [x] Verified every exported link has two existing endpoints. The [historical warning counts](https://github.com/vitrixLab/trade/blob/99dae35452a5fec9b9cb6ff24c69bca00129f6f4/docs/audit/opencode-session-trace.md?plain=1#L88-L92) remain unverified.

## Evidence to reconcile

Codex inspected three separate inputs with Graphify 0.9.53. The partial cache cannot reproduce the original extraction.

| Input | Nodes | Edges | Dangling | Valid candidates | Exact duplicates | Undirected collapses | Unique pairs |
|---|---:|---:|---:|---:|---:|---:|---:|
| Available cache files combined | 2,350 | 4,060 | 567 | 3,493 | 16 | 184 | 3,309 |
| Saved export | 2,752 | 4,179 | 0 | 4,179 | 0 | 0 | 4,179 |
| Synthetic duplicate pair | 2 | 2 | 0 | 2 | 1 | 1 | 1 |

Exact duplicates can also count as collapsed pairs. In the cache sample, 3,493 valid candidates minus 184 collapses gives 3,309 unique pairs. Subtracting the 16 duplicates again would double-count them.

The earlier worker reported 5,052 raw edges, 686 dangling edges and 204 collapses. If those counts describe the same undirected input with no other transformations, they imply 4,162 unique pairs. The export has 17 more. Investigate the difference without assuming a cause.

Local QA records are in `build/session-check-99dae35/qa-result.json` and `build/session-check-99dae35/graph-check.json` on the QA checkout.

## Original export

The local Graphify report lists 254 files, 2,752 nodes, 4,179 links and 243 communities. The saved graph names [the workflow revision](https://github.com/vitrixLab/trade/commit/aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23) as its build commit. The checkout also has uncommitted edits. Record the working-tree diff separately before attributing results to that commit.

No top-level manifest was present at inspection. Verify incremental state before claiming a cache hit.

```text
graphify-out/graph.json
SHA-256 8f475580aac14f42c9046fd4ec1ed92581533871e7547b1b03a0d33bb6ed0e90
```

## Next rebuild checklist

- [ ] Use a separate output directory. Record the revision, dirty paths, exact commands, tool version, file inventory, exclusions and cache mode. Keep the original graph and cache intact.
- [ ] Preserve the merged extraction before graph construction, raw diagnostic logs, intermediate counts and final export locally. Record SHA-256 digests and identify each diagnostic input.
- [ ] Count invalid records, missing endpoints, dangling edges, valid candidates, duplicates, self-loops and directed and undirected pairs. Only subtract disjoint categories.
- [ ] Compare endpoint-pair sets before and after node resolution, merging and export. Explain additions and removals with sanitized examples. Repeat the calculation from the preserved input.
- [ ] Report the new run separately. Keep the historical discrepancy open unless the original evidence is recovered.

### Original inventory and export checks

Run these commands from the repository root. Repeat the graph checks separately against the new output.

```powershell
git rev-parse HEAD
git status --short
git grep -n -F 'Depends(get_db)' aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23 -- backend/app
Get-FileHash -Algorithm SHA256 graphify-out/graph.json
python -B -c "import json; g=json.load(open('graphify-out/graph.json', encoding='utf8')); ids={n['id'] for n in g['nodes']}; print(g['built_at_commit'], len(ids), len(g['links']), sum(e['source'] not in ids or e['target'] not in ids for e in g['links']))"
```

## Return for review

Write `docs/audit/opencode-graph-reconciliation.md` with a backlink to this handoff, a stage-by-stage count table, commands, digests, sanitized evidence and a verdict for each discrepancy. Preserve the [completed session report](https://github.com/vitrixLab/trade/blob/99dae35452a5fec9b9cb6ff24c69bca00129f6f4/docs/audit/opencode-session-trace.md?plain=1#L1-L9).

The new run is reconciled when the recorded transformations reproduce the final pair set and count. Otherwise identify the first divergent stage and its impact. Once the new run reconciles, trace [AssetRegistry](https://github.com/vitrixLab/trade/blob/aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23/include/trading/config/AssetSpec.hpp#L15) and [its tests](https://github.com/vitrixLab/trade/blob/aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23/tests/TradingFrameworkTests.cpp#L47) before investigating deployment relationships.

Use [the linking rule](https://github.com/vitrixLab/trade/issues/29#issuecomment-7771058121) throughout. Pin links to the revision examined. End the report and commit with your actual tool, model, role, UTC timestamp, input revision, checks run and limitations. Keep worker findings separate from reviewer acceptance. Omit credentials, private data and raw graph exports.

### AI transparency

OpenAI Codex - GPT-6 - QA handoff editor - 17 December 2026 UTC. Verified isolated suite totals and examined the cache, export and synthetic example. Original extraction logs remain unavailable. The new rebuild is pending.
