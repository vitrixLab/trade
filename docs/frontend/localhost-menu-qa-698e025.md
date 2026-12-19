# Localhost navigation QA

All four Playwright checks passed in Chromium against the production frontend build of commit 698e025dc9af05ac15ea39273ef38ba970930392 on 127.0.0.1 port 3000. The API health endpoint returned ok.

| Test | Result |
| --- | --- |
| News Media at 320 CSS pixels | Passed |
| News Media at 1280 CSS pixels | Passed |
| Hover switching between menus, Escape and opening Pair Charts | Passed |
| Touch toggle and navigation to Market Collection at 320 CSS pixels | Passed |

The News Media checks exercised keyboard focus return, panel fit, image fallback and opening the gold article. They used a fixture headline and simulated a failed publisher image request.

The scope was limited to frontend/e2e/media-menu.spec.ts and frontend/e2e/research-menu.spec.ts. Touch input was emulated in Chromium.
