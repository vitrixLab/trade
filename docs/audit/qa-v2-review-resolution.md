# QA v2 review resolution

Base [39b6780](https://github.com/vitrixLab/trade/commit/39b678097ac6a2b868e819b73b832a450545734b) · Tested [f94c4ca](https://github.com/vitrixLab/trade/commit/f94c4ca0b2a262e8d70569f71cec176bd21e70bc)

| PR | Integrated head | Resolution and local verification |
| --- | --- | --- |
| [#119](https://github.com/vitrixLab/trade/pull/119) | 0e51dd32a5fa92956ef43d251dd35b87c6594b7b | Preserve programmatic focus and the neutral texture together. The flat BTCUSD fragment test checks focus, texture and absent movement. Image tests distinguish related reading from cards and menu previews. |
| [#122](https://github.com/vitrixLab/trade/pull/122) | 86a060b486d9012ae32858c14d2dd008e836cb32 | Retain the historical observation set. Counted 1,166 relationships across 57 role and route combinations. All five previously failing image cases passed locally. |
| [#125](https://github.com/vitrixLab/trade/pull/125) | 01094a4d1e95b82df8bb6feaf147b6dd23c5746d | The base already escapes the Terms apostrophe. Lint passed. Confirmed 34 states, 760 links, 179 buttons and 37 small targets. All three pinned evidence files match the integrated files. |
| [#115](https://github.com/vitrixLab/trade/pull/115) | 3cddfa94b82ea46b8605363a80a0e561cd8faff1 | Checked that both checkout and update blocks require the QA merge and that e1cc9e9 is an ancestor. No PythonAnywhere deployment or live host validation. |

## Verification scope

OpenAI Codex, GPT-6, Codex CLI 0.172.0. Local Windows QA on 25 December 2026. All four heads are ancestors of the tested commit. Preserve merge history when integrating to keep GitHub's reachability checks useful.

From frontend, ran npm run lint and a Next.js production build with webpack. With the finance pilot enabled, Chrome on port 13000 passed 32 Playwright checks across collection-feed, images, news-images and micro-navigation. These were targeted checks. The historical audit reports describe their original snapshots. Local results do not establish hosted status, independent approval or accessibility certification.

## AAP v1.2.2

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-V2-RES-119",
  "title": "Combined QA v2 review resolution",
  "description": "Local integration and targeted checks across four reviewed heads.",
  "type": "verification_result",
  "lifecycle_status": "DRAFT",
  "claim_status": "VERIFIED",
  "revision": "f94c4ca0b2a262e8d70569f71cec176bd21e70bc",
  "source": {"reference":"https://github.com/vitrixLab/trade/commit/f94c4ca0b2a262e8d70569f71cec176bd21e70bc","authority":"ORIGINATING","persistence_class":"P2"},
  "relationships": [
    {"type":"references","target_id":"https://github.com/vitrixLab/trade/pull/115"},
    {"type":"references","target_id":"https://github.com/vitrixLab/trade/pull/119"},
    {"type":"references","target_id":"https://github.com/vitrixLab/trade/pull/122"},
    {"type":"references","target_id":"https://github.com/vitrixLab/trade/pull/125"}
  ],
  "evidence": [{
    "evidence_id":"QA-V2-RES-119-BROWSER",
    "reference":"https://github.com/vitrixLab/trade/tree/f94c4ca0b2a262e8d70569f71cec176bd21e70bc/frontend/e2e",
    "persistence_class":"P2",
    "artifact_ref":"QA-V2-RES-119",
    "applicable_revision":"f94c4ca0b2a262e8d70569f71cec176bd21e70bc",
    "method":"Local Chrome, four targeted Playwright specs",
    "verification_status":"VERIFIED"
  }],
  "conformance_level":"L1",
  "updated_at":"2026-12-25T05:06:00Z"
}
```
