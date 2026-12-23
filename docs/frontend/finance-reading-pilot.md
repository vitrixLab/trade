# Finance reading pilot · #94

## Placement and visual hierarchy

| Location | Reading task | Treatment |
| --- | --- | --- |
| Overview | Scan headlines after prices | Three compact cards and a link to the full feed |
| Signed-in dashboard | Check the evidence behind a reported holding | Cream Trade scallops on the verification panel. Keep figures, unknown values and review status on solid surfaces. Show two public stories after the sample disclosure. |
| Pair and workspace | Distinguish practice from market data | Reserve dark scallops for synthetic evidence and cream for paper checks. Keep charts plain. |
| News | Read the original story | Publisher, UTC time, local placeholder, direct link and personal actions |
| Blog | Explain a financial concept | Separate authored research notes from external coverage. Keep a stable post anchor for sharing. |

## Pilot boundaries

- Use the fixed publisher list in frontend/lib/headlines.ts. Fetch on the server, cache for 15 minutes and allow partial results. Show at most six stories per publisher. Never infer a story from the reader’s holdings.
- Show only feed metadata. Publisher images are disabled. Use local placeholders until reuse is approved. Before commercial rollout, document rights for each feed and image, expiry, attribution and removal procedures. Disable any source without approval. Use a licensed aggregator to fill coverage gaps.
- Like and Save are personal browser markers. They can be seen by others sharing that browser and are separate from portfolio decisions. Copy link shares a public article URL only.
- Next, add a saved reading list and opt-in account sync with user-scoped storage. Require explicit audience selection, moderation, reporting, blocking and deletion before shared comments or public counts. Keep sponsored content labeled and separate from reporting.

## Acceptance checks

Check 320, 768 and 1200 px widths. Confirm keyboard retry, link copying, persistence after refresh, missing images, source failure and forced colors. Verify signed-out dashboard redirects, visible sample boundaries and unchanged review actions. Check each new publisher for HTTPS links, dated stories and image permissions before enabling it.
