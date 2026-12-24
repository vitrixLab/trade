# In-app source pages

The frontend inventory covers first-party repository links in app routes, shared components, data modules and public assets. Third-party publications and market data providers retain their original attribution links.

| Entry | Former repository target | Standalone page | Access |
| --- | --- | --- | --- |
| Transaction plans | `docs/audit/usd-currency.md` | `/approvals/estimate` | Member |
| Sample portfolio | `examples/portfolio-snapshot.sample.json` | `/dashboard/sample/source` | Member |
| Spot gold evidence | `examples/usgold-paper.sample.json` | `/evidence/usgold/source` | Public |
| Micro Gold evidence | `examples/futures-research.sample.jsonl` line 1 | `/evidence/mgc/source` | Public |
| Nasdaq futures evidence | `examples/futures-research.sample.jsonl` line 3 | `/evidence/mnq/source` | Public |

The estimate describes the synthetic USD schedule in `backend/app/strategies/cost_model.py`. The portfolio uses the USD example for the displayed snapshot. The former pinned PHP example described different balances.

The frontend bundles only these four sample records in `frontend/lib/samples`. When an example changes, review the corresponding page and update its copy. Run `npx playwright test standalone-sources.spec.ts` from the frontend with the local test account enabled. The checks compare each rendered JSON record to its repository example and exercise sign-in, return links and phone layout.
