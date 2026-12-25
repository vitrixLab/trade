# Navigation inventory by page and session

QA v2 at `3ac3df2`. See [findings and test scope](micro-navigation-audit.md). Counts are links and buttons with a rendered box in the entire document at one captured moment, including shared navigation. The final column is proposed acceptance behavior.

| Session | URL | Links / buttons | Main controls | Acceptance check |
|---|---|---:|---|---|
| guest | `/` | 71 / 14 | Guest / Try review demo | Land in Pending and return to Overview without losing a draft. |
| guest | `/workspace?status=pending` | 22 / 4 | Demo / Pending, Draft, Decided and History | Keep each unsent note with its plan and stage. Announce the selected plan and count. |
| guest | `/research` | 10 / 6 | AI research / Journal and collection | After login land on the journal heading. Distinguish sample and provider runs before the buttons. |
| guest | `/market/collection` | 23 / 24 | Collection / Search, sort, saved, source and chart | Preserve query and focus on the symbol. Announce a missing result after refresh. |
| guest | `/market/source` | 29 / 2 | Directory / Symbol link | Allow return to the directory row as well as to Market feed. |
| guest | `/market/source/btcusd` | 15 / 2 | Source / Market feed and View chart | Carry the symbol and current filters through both legs. |
| guest | `/evidence` | 16 / 13 | Charts / Show, Skip chart and Data table | Announce the active pair. Provide a text path past the embedded chart. |
| guest | `/evidence/btcusd` | 35 / 12 | Pair / Chart, source and Market feed | Keep focus visible after switching pairs or returning to the card. |
| guest | `/evidence/usgold` | 33 / 5 | Gold / Inspect sample JSON and Review plan | Reveal the full record link beside the summary. Preserve the return to this disclosure. |
| guest | `/evidence/mgc` | 35 / 2 | Futures / Full sample record | Return to the originating symbol with the disclosure expanded. |
| guest | `/evidence/mnq/source` | 13 / 2 | Full record / Back to evidence | Keep the same symbol and focus the opener. Apply to MGC and USGOLD too. |
| guest | `/finance-research-plus` | 19 / 3 | Macro / Observation history and Reset | Keep the table caption, units and filters together. Announce row count changes. |
| guest | `/finance-research-plus/articles?topic=Cuts&page=2` | 19 / 6 | Library / Topic, institution, Search and Next | Return to the same filtered page and focus its article. |
| guest | `/finance-research-plus/articles/fomc-20240918` | 17 / 2 | Publication / All financial articles and original | Add a contextual return, article-specific title and clearly identified external source. |
| guest | `/finance-research-plus/global-markets` | 28 / 4 | Global markets / Dataset selector and exchange directory | Preserve selected dataset, sort and search. Keep the directory after data. |
| guest | `/news` | 13 / 2 | News / Next and story | Wait for the settled feed before counting cards. Retain page and story ID on return. |
| guest | `/blog?page=2` | 25 / 11 | Blog / Photo, heading and Read article | Use one keyboard stop per article destination. Separate Save and Like. |
| guest | `/blog/reading-gold` | 18 / 11 | Blog article / Research blog and related links | Keep page 2 and restore focus to the opening article. Mark the parent as a section. |
| guest | `/blog/community` | 14 / 2 | Member posts / Post and Write a post | Preserve page on return. Keep Retry and the empty-state action distinct. |
| guest | `/blog/write` | 14 / 2 | Guest author / Check membership | Resume the editor after login. Explain access without implying that login grants it. |
| guest | `/api-tester` | 9 / 6 | API tester / Preset, Send request and Clear result | State destination before sending. Return focus to Send after clearing. Never put keys in URLs. |
| guest | `/accessibility` | 18 / 2 | Accessibility / Pair charts and Report a barrier | Offer a guest-accessible reporting path once a support channel is confirmed. |
| guest | `/privacy` | 18 / 2 | Privacy / Policy links and back navigation | Distinguish local data, server data and external destinations. Preserve reading position. |
| guest | `/terms` | 34 / 2 | Terms / Institutional policies | Check spacing in lists. Use one consistent external-window cue and descriptive publisher names. |
| guest | `/login` | 13 / 4 | Sign-in / Invite, Google and demo | Preserve the requested task and paste support. Keep unrelated reading after sign-in actions. |
| member | `/account` | 20 / 3 | Account / Review plans and Sign out | Name each workspace. On sign-out announce local state retention and clear protected content. |
| member | `/` | 64 / 5 | Member / Team reviews or chooser | Make the team action primary and the simulation explicit. |
| member | `/approvals` | 19 / 3 | Plans / How the estimate works and marker | Explain browser-only review separately from submitting a team decision. |
| member | `/approvals/estimate` | 14 / 2 | Estimate / Back to transaction plans | Focus the original estimate link on return. Preserve the cost breakdown. |
| member | `/dashboard` | 23 / 9 | Portfolio / Snapshot and review marker | Keep the pressed state and announcement in sync across tabs. |
| member | `/dashboard/sample` | 15 / 2 | Snapshot / Source record and Back to dashboard | Distinguish the sample page from the Portfolio navigation parent. |
| member | `/dashboard/sample/source` | 14 / 2 | Portfolio record / Back to sample portfolio | Restore the source link. Recheck authorization on direct links. |
| member | `/blog/write` | 15 / 2 | Member author / Entitlement check and member posts | Handle unavailable, denied and expired states separately. Protect unsent text. |
| member | `/research` | 15 / 6 | Member research / Saved runs, reuse and generation | Retain the selected run. Announce completion and clarify when generation is unavailable. |

## Additional routes outside the automated sample

| URL | Evidence | Acceptance check |
|---|---|---|
| `/news/[id]` | Opened from page 2 | Return to the same headline or announce that the feed changed. Use a specific document title. |
| `/workspaces/[workspace_id]/reviews` | Opened both filters with a local account, no editable item available | Keep the workspace and status on return. With a seeded review, test typing, evidence, Back, expiry and a rejected submission. |
| `/blog/community/[id]` | Code inspection only | Preserve the originating page, identify the article in the document title and recover cleanly if removed. |
