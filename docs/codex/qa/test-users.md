# Guest usability report and test plan

**30 December 2026 · Trade Analysis · Local QA**

**Decision — Fix the local build before scoring usability.** Fresh guests could not reliably navigate [the requested homepage](http://127.0.0.1:3000/). A separate QA build allowed further exploration. Its results cannot establish that port 3000 passed.

**Main design finding** — The most prominent button led to a team review queue. The personal practice example was under **AI Research → Research overview → Run or reuse**. Make the distinction between reviewing someone else's plan and trying your own example clear at the first choice.

## 1. Evidence and limitations

This report covers nine simulated guest perspectives. No participants were recruited, timed, interviewed or assigned IQ scores. The profiles describe tasks and familiarity. Browser actions establish what worked in a session. They cannot establish what a person would discover or understand.

| Environment | Observed behavior | Interpretation |
|---|---|---|
| Requested site, port 3000 | The homepage returned HTTP 200. A stylesheet and JavaScript chunks 3789 and 9722 returned 500. Times New Roman appeared. AI Research stayed collapsed. Sign in and Collection data led to error pages. Reload repeated the Collection error. | **Blocked.** Resolve asset delivery before judging the intended layout. Root cause remains unconfirmed. |
| Temporary comparison, port 13001 | A separate existing QA build loaded navigation and the journal. Some related-reading images returned 503. | **Partial comparison only.** The server was stopped afterward. Build equivalence was not established. |
| Conditions | Headless Microsoft Edge, fresh guest contexts, 1366, 390 and 320 CSS-pixel widths, 768-pixel height. Walkthroughs began at the homepage. | No personal session, real orders or production changes. No full accessibility audit. |

The comparison build had **Approve** selected before any reviewer choice. The [PR #141 review form](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/workspace/plan-queue.tsx) contains a correction. Verify the intended build independently before reopening that issue.

## 2. Guest test users

Ask participants what they already know before assigning a scenario. Device, input method and financial familiarity are independent dimensions. One person can cover several rows. All observations below refer to the comparison build.

| ID | Guest perspective | Task prompt | Evidence or open question |
|---|---|---|---|
| G01 | No trading experience | What can I do here? | The heading was “Research workspace.” Test whether visitors recognize practice trading unaided. |
| G02 | Curious about Bitcoin | Can I try this without spending money? | The journal showed “Local demo” and a simulated result. Understanding of account requirements is unverified. |
| G03 | Familiar with buying and selling | Let me try an example. | The main button opened plan reviews. An example was reachable through the research menu. |
| G04 | First-time planner | Can I choose my own amount and exit prices? | The journal offered preset examples. A custom personal plan could not be completed there. |
| G05 | Fee-conscious guest | What did I keep after costs? | The result showed net gain and fee impact. Test whether visitors can explain the calculation. |
| G06 | Casual market follower | Find gold and check when the price was observed. | Searching “gold” returned XAU/USD, source, observation time and last attempt. |
| G07 | Intermediate trader | Compare timeframes and explain which price settled my trade. | EUR/USD showed a daily reference rate. The simulated exit and market quote do not establish a personal fill. |
| G08 | Mobile-first guest | Switch markets and read the result. | A 390px session switched to EUR/USD. The 320px result dialog showed no document-level horizontal overflow. Real touch usability remains untested. |
| G09 | Keyboard-only guest | Reach the research menu without a mouse. | Tab reached AI Research and Enter expanded it. Full keyboard completion, focus return and screen-reader output remain unverified. |

## 3. Four questions every guest should be able to answer

### Q1. What is this website for?

**Observed** — “Team workspace demo,” “Research workspace” and “Try review demo” introduced a reviewer task. Five nearby actions competed for attention, including API tester.

**Proposed change** — Lead with “Practice trading without risking real money.” Follow with “Choose a market, try an example and see what changed.” Give **Try an example** primary emphasis. Keep team review available separately.

**Human check** — Show the fully rendered homepage for five seconds, then hide it. Ask “What do you think this site lets you do?” Record the answer verbatim before giving hints. Success means the visitor identifies simulated trading or learning with pretend money.

### Q2. Is my money safe?

**Observed** — The gold example was labelled synthetic and used a fixed replay. The journal displayed a simulated exit beside a changing market quote. Guest understanding of that distinction was not measured.

**Proposed change** — Keep “Practice money” visible beside the action and result. Label the example price and current observation separately. Explain fees, source, age, whether the action places a real order and where examples are saved.

**Human check** — Before the first action ask “What happens if you continue? What, if anything, could change in a real account?” Success means the visitor recognizes the simulation and can identify which price belongs to the example.

### Q3. Where do I start?

**Observed** — “Try review demo” opened a pending review. “Gold paper scenario” opened fixed evidence. The journal was under **AI Research → Research overview**. “Run or reuse” opened an example result.

**Proposed change** — Offer a direct guest example. Keep market exploration available. Present personal saving only when supported, and explain membership before requesting sign-in.

**Human check now** — From the homepage ask “Show me how you would try a trade without using real money.” Record the first click, wrong turns, hints and whether the guest reaches a result.

**Future check** — Once personal plans exist, use a separate invited test account. Ask the participant to save a valid plan within two minutes without assistance. Record a missing feature as unavailable, never as user failure. Do not time a market-driven exit.

### Q4. How will I know what happened?

**Observed** — A BTC/USD example showed a simulated exit of $45,100 and a net gain of $0.10. A separate market quote showed $48,643.57 during that session. These are historical screen values. The example said fees absorbed 90% of gross profit.

**Proposed change** — Group entry, exit, gross change, fees and net outcome together. Explain why the example ended. Give the current quote a separate heading. Keep exit reason distinct from the proposed after-fees win rule pending owner confirmation.

**Human check** — Ask “Did the example gain or lose money? How much after fees? Which price determined the result?” Success requires a correct direction, net amount and explanation. For future personal results, replay a known sequence and check that an earlier stop cannot be overwritten by a later target.

## 4. Retest order

| Priority | Action | Evidence needed to close |
|---|---|---|
| P0 | Restore the requested site. | Record served revision and build ID. Confirm CSS and JS load in a fresh browser, menus respond and login and collection work after reload. |
| P1 | Clarify the guest starting point. | Record first clicks and five-second answers. Confirm the main action leads to the advertised example. |
| P1 | Separate examples, market data and personal records. | Verify timestamps, readable fee breakdown and clear labels when switching pairs. Confirm guests cannot create personal records. |
| P1 | Verify the review decision default. | Neither decision is selected initially. A reason alone cannot submit the review. |
| P1 | Complete accessibility checks. | Test touch, keyboard completion, visible focus, Escape and focus return, 200% zoom, 320px reflow, contrast, reduced motion and screen-reader announcements. |
| P2 | Verify image fallbacks. | Confirm failed related-reading images preserve understandable links and stable layout. |

Keep access controls and price reliability as separate release gates. See the [published v4 audit handoff](https://github.com/vitrixLab/trade/blob/3b258b2e01163acfcbb8c5c76fe450be43aed20f/docs/claude/claude-handoff-pr-141-surgical-updates-v4.md).

## 5. Repeatable session record

Start each guest at the homepage in a fresh context. Run Q1 before mentioning trading. Do not reveal menu names or the expected route. Use synthetic examples only. Record the first unaided attempt separately from assisted retries. Stop if a task would place a real order, expose private data or require an unauthorized account.

| Anonymous ID | Build and viewport | Task | First action | Time | Hints or wrong turns | Outcome | Participant explanation |
|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — |

Use **completed unaided**, **completed with help**, **blocked by site**, **feature unavailable** or **not tested**. Record technical failures separately from comprehension. Exclude names, credentials and account information. Report participant counts and observed results before making claims about typical users.

## 6. Research basis

- [OECD Survey of Adult Skills](https://www.oecd.org/en/publications/do-adults-have-the-skills-they-need-to-thrive-in-a-changing-world_b263dc5d-en/full-report/literacy-numeracy-and-adaptive-problem-solving-among-adults-in-2023_10f6782f.html) informed separate checks for reading, numeracy and navigation.
- [FINRA Foundation investor follow-up](https://www.finrafoundation.org/sites/finrafoundation/files/2024-10/Where-Are-They-Now-Following-Up-With-the-New-Investors-of-2020.pdf) informed the distinction between prior experience and demonstrated investment knowledge.
- [Investor.gov order types](https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders) informed the distinction between a displayed quote and an execution price.
- [W3C clear words](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o3p01-clear-words/) and [W3C reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) informed the language and narrow-screen checks.

The five-second and two-minute targets come from the project brief. Both await human validation.
