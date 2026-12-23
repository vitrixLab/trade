# Graphify extraction and export reconciliation

Response to the [OpenCode Graphify reconciliation handoff](https://github.com/vitrixLab/trade/blob/a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5/docs/audit/opencode-session-handoff.md). Examined revision: [`a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5`](https://github.com/vitrixLab/trade/commit/a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5), branch `agent1/51-p0-workflow`.

[Issue #51 | assignment register](https://github.com/vitrixLab/trade/issues/51) | [Issue #58 | Agent 1 workflow](https://github.com/vitrixLab/trade/issues/58) | [Documentation and linking protocol](https://github.com/vitrixLab/trade/issues/29#issuecomment-7771058121)

The new run is reconciled: the preserved extraction, raw diagnostics, node-resolution replay, build trace and export reproduce 4,319 final edges and the same directed and undirected endpoint-pair sets. The historical worker counts remain unreconciled. The original export was not modified.

## Scope and inputs

| Item | Value |
| --- | --- |
| Input revision | `a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5` |
| Branch | `agent1/51-p0-workflow` |
| Working tree | dirty: 42 modified paths and 9 untracked entries at capture; full list is in `build/graph-reconcile-a570ff0/preserved/build_metadata.json` |
| Original graph | `graphify-out/graph.json`, built at `aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23` |
| Original graph SHA-256 | `8f475580aac14f42c9046fd4ec1ed92581533871e7547b1b03a0d33bb6ed0e90` |
| New graph | `build/graph-reconcile-a570ff0/graphify-out/graph.json` |
| New graph SHA-256 | `1dfa7f5f4914052331f46434570fe03e0268c44966371a42f9213fc08231cabb` |
| Tool versions | Graphify `0.9.53`; NetworkX `3.6.1`; Python `3.12.5` |
| Rebuild driver | `build/graph-reconcile-a570ff0/scripts/rebuild.py` |
| Capture log | `build/graph-reconcile-a570ff0/logs/rebuild.log`, SHA-256 `978591f6d48bdcae872495869bc28f842d91a4021ac63d9ed1d5a5543cbaddc7` |

The checkout is dirty, so the run describes the working tree at the recorded revision, not a clean checkout of the commit. The original saved graph names the earlier workflow revision. The preserved [session trace](https://github.com/vitrixLab/trade/blob/a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5/docs/audit/opencode-session-trace.md) was not modified.

### Inventory and exclusions

Detection found 262 files and 158,428 words: 182 code files, 80 documents, and no papers, images or videos. It recorded 18 unclassified files, one ignored path (`frontend/test-results`), 19 pruned noise directories, zero skipped sensitive files and zero walk errors. The complete unclassified and pruned-path lists are in `build/graph-reconcile-a570ff0/preserved/inventory.json`. The repository `.gitignore` and 39 Graphify ignore patterns applied, and the rebuild wrote to a separate output directory.

### Commands

The separate output cache was first restored from a copy of the original cache and the eight authored semantic entries were seeded. This did not write to `graphify-out/`.

```powershell
$python = 'C:\Program Files\Python312\python.exe'
$out = 'D:\citrixlabph\trade\build\graph-reconcile-a570ff0\graphify-out\cache'
$orig = 'D:\citrixlabph\trade\graphify-out\cache'
if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out -Recurse -Force }
Copy-Item -LiteralPath $orig -Destination $out -Recurse -Force
& $python -B 'build\graph-reconcile-a570ff0\scripts\seed_semantic_cache.py'
& $python -B 'build\graph-reconcile-a570ff0\scripts\rebuild.py' 2>&1 | Tee-Object -FilePath 'build\graph-reconcile-a570ff0\logs\rebuild.log'
```

Revision and original-export checks:

```powershell
git rev-parse HEAD
git status --short
Get-FileHash -Algorithm SHA256 graphify-out/graph.json
```

`rebuild.py` performs detection with `detect(ROOT, cache_root=OUT_BASE)`, AST extraction with `extract(code_paths, cache_root=OUT_BASE, root=ROOT, parallel=False)`, semantic cache replay with `check_semantic_cache(...)`, the skill-style merge, raw diagnostics, the traced `build_from_json(directed=False)`, clustering, analysis, `to_json`, report generation, pair-set comparisons, repeat replay and original-preservation checks.

## Extraction and cache mode

AST extraction covered 182 code files. Of 132 cache-eligible files, 94 were hits and 38 were misses; 50 JavaScript/TypeScript files bypass the AST cache by design (`.ts` 23, `.tsx` 23, `.js` 2, `.mjs` 2). All 88 uncached files were extracted. AST produced 2,638 nodes and 4,954 edges.

The AST cache grew from 113 to 134 entries (+21, none removed). Of the 38 misses, 21 were cached after extraction and 17 remained uncached. Those 17 are data-shaped JSON files that the JSON extractor declares `skipped` by design (Graphify #1224): 15 were `data json (not a config/manifest)` and two had a non-object root. Zero-node results are not cached. Examples include `examples/market-bars.sample.json` and `evidence/issue-51/old.json`; the full list and reasons are in `build/graph-reconcile-a570ff0/preserved/ast_probe.json`.

Semantic extraction was a cache replay only; no live LLM call occurred. All 80 document files had entries in prompt namespace `pd5fd89c46bb5` (72 original entries plus eight authored entries, zero uncached). The semantic cache produced 187 nodes, 253 edges and 14 hyperedges. The eight authored entries cover the three backend requirements files, `docs/audit/usd-currency.md`, the two OpenCode audit session documents, and the two `docs/audit/pr-87-aap/` documents. The semantic cache manifest digest is `a984cab5b1462eeb1ef279646b37a15d79ea4be4ab06c9c6552307eb99377ea2`.

## Stage-by-stage counts

### Node merge and ingest

| Stage | Count |
| --- | ---: |
| AST nodes / edges | 2,638 / 4,954 |
| Semantic nodes / edges / hyperedges | 187 / 253 / 14 |
| Merged node records | 2,825 |
| Unique merged node IDs | 2,824 |
| Semantic nodes added / skipped duplicate IDs | 187 / 0 |
| Merged edge records | 5,207 |
| `add_node` calls | 2,825 |
| Duplicate-ID node adds | 1 (`frontend_lib_demo_plans_planstatus`) |
| Ghost nodes removed | 0 |
| Final nodes | 2,824 |

### Edge records

| Stage or category | Count | Unit and relationship |
| --- | ---: | --- |
| Preserved merged edges | 5,207 | edge records |
| Non-object edges | 0 | disjoint invalid category |
| Missing endpoints | 0 | disjoint invalid category |
| Self-loops | 0 | disjoint invalid category |
| Dangling endpoints | 701 | disjoint invalid category |
| Valid candidates | 4,506 | 5,207 - 701 |
| Semantic rekey map | 0 | no node IDs remapped |
| Document-twin remap / dropped self-loops | 0 / 0 | 5,207 edges remained |
| Unresolved endpoints after build resolution | 675 | 26 net fewer than the 701 raw dangling records |
| Edges after endpoint resolution | 4,532 | 5,207 - 675 |
| Self-loops resolved/dropped | 0 | |
| Filtered: cross-language | 7 | disjoint outcome |
| Filtered: generic downgrade | 10 | disjoint outcome |
| Filtered: reverse duplicate | 2 | disjoint outcome |
| `add_edge` calls | 4,513 | 4,532 - 19 filtered |
| Added new pairs | 4,319 | disjoint outcome |
| Overwrote existing pairs | 194 | disjoint outcome |
| Final graph edges | 4,319 | 4,319 unique undirected pairs |

The disjoint outcomes sum exactly to the 5,207 preserved edges: 4,319 added + 194 overwritten + 7 cross-language + 10 generic-downgrade + 2 reverse-duplicate + 675 unresolved.

Exact duplicates (16) and same-endpoint collapses (204 directed, 206 undirected) are overlapping diagnostics, not additional disjoint removals. Subtracting both duplicates and collapses would double-count the same records. Diagnostic pair counts are 4,302 directed / 4,300 undirected for valid candidates, while the final graph has 4,319 pairs.

### Pair sets

| Pair source | Directed | Undirected | Change |
| --- | ---: | ---: | --- |
| Raw merged, non-empty endpoint pairs | 4,991 | 4,989 | baseline |
| Raw valid candidates | 4,302 | 4,300 | removed 689 unique pairs when dangling records were excluded |
| After semantic rekey | 4,991 | 4,989 | no change; rekey map was empty |
| After document-twin remap | 4,991 | 4,989 | no change; remap and edge drops were zero |
| Resolved endpoints | 4,328 | 4,326 | +26 pairs recovered by node resolution |
| Accepted by `add_edge` | 4,319 | 4,319 | removed 9 directed / 7 undirected entries after filters |
| Final in-memory graph | 4,319 | 4,319 | no change |
| Exported links | 4,319 | 4,319 | no change |

These are unique pair sets, while the edge table is edge records; multiple records can share a pair. The 19 filtered records therefore do not map one-for-one to the 9 directed / 7 undirected pair entries that disappeared. Full pair sets and digests are in `build/graph-reconcile-a570ff0/preserved/pair_sets.json` and `pair_set_comparison.json`.

### Sanitized examples

- Removed from raw-all to raw-valid: `backend_app_api_v1_endpoints_account` to `app_core_config`, `imports_from`, source `backend/app/api/v1/endpoints/account.py` L24. At least one endpoint was dangling in the raw extraction.
- Added after node resolution: `backend_app_api_v1_endpoints_market` to `backend_app_market_data`, `imports_from`, source `backend/app/api/v1/endpoints/market.py` L6.
- Removed after the build filters: `backend_tests_test_deployment_deploymenttests_legacy_database` to `schemas_research_experiment_schema_defs_text`, `calls`/`INFERRED`, source `backend/tests/test_deployment.py` L86.
- Overwrite example: `backend_app_api_v1_endpoints_ai_research_ai_chat` to `backend_app_schemas_ai_research_chatrequest` replaced relation `references` with `uses` (`INFERRED`). The pair already existed, so the edge count did not increase.
- Accepted to final graph, and final graph to export: zero added and zero removed pairs in both directions.

## Verdicts

| Question | Verdict | Basis |
| --- | --- | --- |
| Does the new run's recorded transformation reproduce its final pair set and count? | **Reconciled** | Disjoint outcomes sum to 5,207; trace replay matches 2,825 node adds, 0 removes and 4,513 edge adds; replay and graph pair sets match; export matches graph. |
| Are the original worker's 5,052 raw / 686 dangling / 204 collapsed counts explained? | **Unresolved** | No original pre-build logs or preserved raw extraction exist. The new run is a different input and stage capture, so its 5,207 / 701 / 204-206 counts cannot verify the historical claim. Keep it open. |
| Is the saved original export endpoint-valid? | **Verified** | All 4,179 saved links have endpoints among 2,752 nodes. This verifies integrity only, not extraction completeness. |
| Why did the AST cache grow by 21 rather than 38? | **Explained** | 17 JSON misses were skipped data JSON, produced zero nodes and were not cached. |
| Is the new export a byte-identical replacement for the original? | **No, and not expected** | Different input revision, dirty working tree, cache state and eight authored semantic entries. The original graph was preserved unchanged. |

The new export has 2,824 nodes, 4,319 links, 14 hyperedges and 257 communities. The original saved export has 2,752 nodes, 4,179 links, 7 hyperedges and 243 communities. The +72 nodes and +140 links are not attributed solely to code changes because the semantic layer and working tree also differ.

## Repeat calculation and export checks

The preserved raw extraction was replayed through the build calculation. Raw SHA-256 before and after replay was the same (`f02c5e...b363a2`); diagnostics, outcome counts, node adds/removes, edge events, node set, directed pairs and undirected pairs all matched. Repeat graph: 2,824 nodes and 4,319 edges. Directed-pair digest: `78315949521d2873be78aad9e359a9ca043b83deaff80fabce109dce879b91a2`; undirected-pair digest: `a495faae785fe1a51270025376065938ab61531485ff6342886ac5bba1a9cb59`.

The export check found 0 dangling links, 0 self-loops, 0 duplicate undirected link pairs, 4,319 unique directed and undirected pairs, community assigned to every node, confidence score on every link, and no reserved `_src`/`_tgt` keys left in exported links.

## Original preservation and digests

The original `graphify-out/` manifest had 193 files before and after. `graph_sha256_before` and `graph_sha256_after` both equal `8f475580...6ed0e90`; `full_manifest_unchanged` is true and `changed_files` is empty. One caveat: earlier probes may have refreshed the original `cache/stat-index.json` metadata before this run's before-snapshot. Original graph bytes and cache entry bodies are preserved.

| Artifact | SHA-256 |
| --- | --- |
| Original `graph.json` | `8f475580aac14f42c9046fd4ec1ed92581533871e7547b1b03a0d33bb6ed0e90` |
| New `graph.json` | `1dfa7f5f4914052331f46434570fe03e0268c44966371a42f9213fc08231cabb` |
| `raw_merged_extraction.json` | `f02c5e822476eb73d96036e77b07276207b43d0b7432c4703d491f23e6b363a2` |
| `ast_extraction.json` | `975300fa34ee308632ad8ea2fdca17f22a5f9835bb794d47321e40edef2440f1` |
| `ast_probe.json` | `9e37b00c0878fce637027a0c53fd8f4a898f8b1d3a77503921ea66f1e789a5f4` |
| `semantic_cached.json` | `0b8597af5a87e66a7b6ad51880f50ed087a3932bef74810fdec6c75fd7bcdf10` |
| `diagnostics_raw_merged.json` | `c0601c85f4103ca758836ea98b229e8b3daf4a92a68658b7f85984acb3ade5a6` |
| `logs/diagnostics_raw_merged.txt` | `44dc25f0794f85580316c5836198bed42b99d8cba94e34fc46e32c433984259f` |
| `build_trace.json` | `a406eb9ba1a23498df02af2d575bf182a81c067e70719fd3005fd46ceddf2948` |
| `pair_set_comparison.json` | `fc4ed8d6745b72f0564a8ec5b5ccd9e9915c68e2afbc68b6d1b79eff8f327c9a` |
| `repeat_calculation.json` | `f2449b64ffbbd7feb0c73b0709f6245d078712ce02ab82ed1c6301067c0308dc` |
| New `GRAPH_REPORT.md` | `e686f21ae845b06781f6150b6ec6a7b8b12a73fb411689e075008365fc603cc7` |
| New `.graphify_analysis.json` | `0a37cd38ccd9764cad47d79004e0a4fd684095a2e17870d15be33931f666f62e` |

## Post-reconciliation AssetRegistry trace

Scope note: this traces the registry and its tests first; deployment relationships were not investigated in this step.

`AssetRegistry` is declared at [`include/trading/config/AssetSpec.hpp`](https://github.com/vitrixLab/trade/blob/a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5/include/trading/config/AssetSpec.hpp#L15) as three `AssetSpec` members: `mnq`, `mgc` and `gc`. `AssetSpec` carries `symbol`, `tickSize`, `tickValue`, `marginLimit` and `session`. The header also declares `loadDefaultRegistry()` and `specFor()`.

[`src/trading/config/AssetSpec.cpp`](https://github.com/vitrixLab/trade/blob/a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5/src/trading/config/AssetSpec.cpp#L5) defines MNQ as tick 0.25, value 0.50, margin 500, `us_regular`; MGC as 0.10, 1.00, 1,000, `twenty_four_hour`; GC as 0.10, 10.00, 5,000, `twenty_four_hour`. `specFor` selects MGC or GC by exact symbol and falls back to MNQ for every other symbol.

[`AssetRegistryTest`](https://github.com/vitrixLab/trade/blob/a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5/tests/TradingFrameworkTests.cpp#L47) constructs the default registry once per test. Ten tests at L52-L100 cover tick size, tick value and margin for all three assets, plus unknown-symbol fallback to MNQ. Other tests in the same file instantiate the registry for session filtering (L109), strategy engine setup (L317), and further asset-spec consumers (L180, L188).

Graph relationships in the new export agree with the source trace: `AssetRegistry` contains `mnq`, `mgc`, `gc`; `AssetSpec` is referenced by `Config`, `SessionFilter`, the risk manager, the strategy engine and `ResearchRun`; the test fixture references `AssetRegistry` at L49; and `Config::loadConfig` calls `loadDefaultRegistry` (inferred). These are structural/code relationships, not evidence that a deployment uses the same registry values.

## Limitations

- The working tree was dirty. Full changed paths are recorded in `build_metadata.json`; results describe this tree, not a clean commit.
- The semantic layer is cache replay, including eight entries authored for this investigation. No live LLM extraction or independent semantic review occurred.
- Historical worker counts and their processing stage remain unavailable. This report does not resolve that discrepancy.
- Earlier cache probes may have refreshed original stat-index metadata. The original graph and cache entry bodies were checked unchanged during this rebuild.
- Step 5 curated labels were not performed; the report and export use `Community <id>` placeholders, and no HTML visualization was generated.
- JS/TS cache-bypass files were re-extracted on every run as required by Graphify 0.9.53; AST extraction used `parallel=False`.
- These are worker findings. Reviewer acceptance, merging and deployment are separate decisions. No commit or deployment action was performed.

---

**AI transparency:** OpenCode - model `opencode/subq-savant-1.4-free` - Graphify reconciliation investigator and report author - 2026-12-17T18:10:51Z - input revision `a570ff0a5aa5062d9fb2345234e91c83ae7ce5f5` - checks run: detection/inventory, AST cache explanation, semantic cache replay, preserved merge diagnostics, traced build replay, directed/undirected pair-set comparison, repeat calculation, export integrity, original `graphify-out` manifest preservation, post-reconciliation `AssetRegistry` source and test trace - limitations: dirty working tree, cache-replayed semantic layer, unavailable historical pre-build logs, possible earlier stat-index refresh, no curated community labels, no deployment verification.
