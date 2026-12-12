# Specialist run and evidence architecture

**Design for review · 12 December 2026.** Follow the [system architecture](../../../ARCHITECTURE.md), [request and authorization map](../../database/request-flows.md) and [physical store catalog](../../database/data-architecture.md) for the implementation on `main` at `6e6821c2b5154b82999fd5df190537bc7fca944e`. The diagrams below describe a proposed private workflow.

## Evidence available now

| Boundary | Observed behavior | Remaining test |
| --- | --- | --- |
| Main | Next.js renders workspace reviews. FastAPI checks active membership and the role for each operation. The [Celery memo and signal tasks](../../../backend/app/tasks/ai_tasks.py) return placeholders. | Verify deployed worker, broker, result store and recovery independently. |
| Recorded preview | Agent 2 verified `ccf2e51f5421e1b4ac1d58cd8c1403f7f1f2da65`, including six downloads. [Browser matrix](https://github.com/vitrixLab/trade/issues/43#issuecomment-7627128273) | Keep the recorded preview available as a control. |
| Asynchronous local branch | Agent 1’s `13c1b5baff55684955867139906368993502fb6c` uses the local Next.js jobs route, an in-memory queue of up to 32 records and the [pinned #41 reader](https://github.com/vitrixLab/trade/pull/41). The synthetic run uses one reader at a time. A browser tab retains job IDs. | Agent 2 reruns the exact revision using its `frontend/docs/WORKER_RUNS.md`. Independent review, durable private runs and model inference remain open. [Handoff](https://github.com/vitrixLab/trade/issues/2#issuecomment-7638775354) |
| Performance | 500 pairs completed. The five-run median of paired p95 was 2,723.6 ms and the maximum warm Python allocation was 23.166 MiB. Ten of twenty timing metrics exceeded stability limits. | Use the controlled repeat in [#43](https://github.com/vitrixLab/trade/issues/43#issuecomment-7637920763) before drawing conclusions about capacity. |

## Proposed private run

```mermaid
sequenceDiagram
    actor Analyst
    participant UI as Next.js
    participant API as FastAPI
    participant Store as Workspace records
    participant Worker as Research worker
    participant Risk as Risk engine
    actor Reviewer
    Analyst->>UI: Choose plain mode or a specialist and request a scenario
    UI->>API: Submit with session, workspace and retry key
    API->>Store: Verify workspace, active role, seat, tier, data rights and policy
    alt Denied or missing required policy
        API-->>UI: Refuse submission with zero candidates
    else Authorized submission
        API->>Store: Commit run and dispatch record together
        API-->>UI: Accepted with scoped run ID
        Worker->>Store: Claim once and recheck current workspace grants
        alt Revoked seat, role change or tier no longer permits request
            Worker->>Store: Stop before reading inputs with zero candidates
        else Authorized to read
            Worker->>Worker: Verify receipt, archive, decision and feature close
            alt Replay failed or binding policy unavailable
                Worker->>Store: Stop with reason and zero candidates
            else Verified inputs
                Worker->>Risk: Calculate with fixed inputs and binding limits
                Risk-->>Worker: Values, vetoes and reasons
                Worker->>Worker: Compare cited explanation with engine output
                Worker->>Store: Recheck current role, seat, tier, data rights and policy at completion
                alt Access lost, stale policy, veto or contradictory output
                    Worker->>Store: Suppress proposal and record reason with zero candidates
                else Current access and consistent output
                    Worker->>Store: Commit evidence and eligible result once
                end
            end
        end
    end
    UI->>API: Request status, download or export
    API->>Store: Recheck workspace, role, seat and rights for this operation
    alt Foreign or revoked
        API-->>UI: Hide run metadata and refuse access
    else Current access
        API-->>UI: Return permitted fields only, excluding private reflections and progress
    end
    opt Current analyst submits eligible proposal after revalidation
        Analyst->>API: Submit plan with evidence edition IDs
        Reviewer->>API: Record decision and reason
        API->>Store: Verify distinct reviewer and commit decision with audit
    end
```

Refuse unauthorized requests before creating a job. Dispatch through a committed queue record so a crash between database commit and dispatch can be retried. Reuse a retry key only for the same request hash. Return a conflict for changed inputs. A duplicate delivery must observe the original result or claim an expired lease before resuming. Commit a terminal result once. After revocation, deny reads, downloads and exports even if a tab knows the job ID.

The worker receives approved inputs and the minimum presentation settings. Verify both timestamps before selecting the observation window. Preserve the archive, receipt database and captured decision together. Stop for failed replay, unknown data rights, missing binding policy or an unavailable risk check. Record the reason with zero actionable candidates. Reject any model output that changes an engine value, hides a veto or cites an absent source. The human sees the source edition, assumptions, counterevidence, costs and uncertainty. A character can explain a veto and suggest a learning exercise.

## Implementation gaps and acceptance examples

The local UI serves an explicitly enabled synthetic bundle. Its loopback and origin checks do not establish workspace identity. The existing workspace plan API checks active membership. Its decisions and evidence are separate from the in-memory job queue. The [offline access examples](test_access.py) exercise the proposed rules with synthetic identities. Private worker integration remains open for all six cases.

| Case | Missing implementation and observable requirement |
| --- | --- |
| AUTH01 | Bind a durable job to a workspace, member and grant revision. Reauthorize at submission, claim and completion. A revoked seat before claim must cause zero source reads. A revocation before completion must prevent result publication. |
| AUTH02 | Scope job, status, evidence and export queries to the authorized workspace. A valid ID from a second workspace yields the same absence response as an unknown job. Check the operation again on each request. |
| AUTH03 | Version seats and paid entitlements. If Pro changes to Go during queueing, stop a comparison before reading inputs. Keep previously authorized evidence and veto reasons available subject to current data rights. |
| PREF01 | Store consent, confirmation and expiry separately from binding limits. A declined or expired profile selects neutral wording while keeping a confirmed tighter limit. |
| PREF02 | Record willingness and capacity independently. Explicit conflict requests clarification, keeps neutral guidance and cannot relax the cap. Never use behavior or the selected character to resolve the conflict. |
| PREF03 | Separate private profile data from team records. Allowlist shared fields for export, model input and telemetry. Apply withdrawals and deletion records before restored data becomes readable. Verify backup handling and retention with the data owner. |

## Proposed logical ownership

```mermaid
erDiagram
    WORKSPACE_MEMBERS ||--o{ PROFILE_VERSION : owns
    WORKSPACE_MEMBERS ||--o{ MILESTONE : earns
    WORKSPACE_MEMBERS ||--o{ WORKER_RUN : requests
    WORKSPACES ||--o{ GRANT_VERSION : controls
    WORKSPACES ||--o{ POLICY_VERSION : constrains
    PROFILE_VERSION o|--o{ WORKER_RUN : personalizes
    GRANT_VERSION ||--o{ WORKER_RUN : permits
    POLICY_VERSION ||--o{ WORKER_RUN : limits
    WORKER_RUN ||--o{ RUN_EVIDENCE : cites
    EVIDENCE_EDITIONS ||--o{ RUN_EVIDENCE : identifies
    WORKER_RUN ||--o{ MILESTONE : verifies
    EVIDENCE_EDITIONS ||--o{ PLAN_EVIDENCE : supports
    TRANSACTION_PLANS ||--|{ PLAN_EVIDENCE : cites
    TRANSACTION_PLANS ||--o| PLAN_DECISIONS : receives
```

The existing membership, evidence and plan records anchor this design. The proposed records below require a workspace key on every join and a membership check on every private operation. Enforce a composite workspace and user reference for each member-owned row. Legacy bearer-written `research_records` lack a workspace key and cannot establish ownership.

| Proposed record and identity | Readers and writes | Correction, retention and export |
| --- | --- | --- |
| Profile version · workspace, user, version | Member opts in and chooses style, consent scope, risk answers, confirmation and expiry. Give the renderer a restricted view. | Append corrections and stop applying an expired or withdrawn version. Allow private export and reset. Keep reflection text out of shared records, telemetry and model prompts. |
| Grant and policy versions · workspace, version per record type | Authorized administrator versions seats, tier, role requirements, data rights and effective dates. A separate risk authority versions limits. | Recheck at start, completion, read and export. Preserve dated references used in reviews. On downgrade, disable newly restricted actions and retain authorized review history. |
| Worker run · workspace, run ID | Server records actor, request hash, retry key, claim, times, mode, specialist, profile reference if present, policy and grant versions. Worker writes results. | Pin code, source hashes, cutoffs, model, prompt and output schema versions when used. Keep derived presentation separate from calculation and policy verdict. Reconcile interrupted runs during restore. |
| Run evidence · workspace, run ID, edition ID | Worker links authorized source metadata, receipt reference and hashes. Reviewers receive only permitted editions. | Correct by creating a successor edition. Restore the exact prior references. Check redistribution rights before export. |
| Milestone · workspace, user, exercise, rubric version | Member sees their own earned progress. Verifier records the qualifying run and date once. | Deduplicate retries atomically. Let the member hide or reset progress. A changed rubric requires a fresh assessment. Exclude personal scores from workspace exports. |

Before a customer pilot, define expiry periods, deletion and backup handling for each class. On profile deletion, remove personal answers and detach optional references according to the approved retention policy. Preserve only the minimum non-personal policy and evidence facts needed to explain a recorded decision. Test withdrawal, seat revocation, workspace switching, two concurrent submissions and restore from a consistent backup. [Governance sources](evidence.md#methods-and-governance) · [Rollout gates](../../database/multitenancy/integration-plan.md)

For plan submission, use the [existing workspace endpoints](../../database/request-flows.md) and the [Week 4 example](https://github.com/vitrixLab/trade/blob/f217b8fcdedd8f948deca14f357d42eb8a6082e3/docs/research/black-scholes-merton/README.md#human-review). The owner or analyst submits, a different active reviewer decides, and both see the same evidence edition. Only the research conclusion enters the decision record.
