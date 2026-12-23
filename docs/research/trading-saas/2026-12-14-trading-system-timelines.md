# Trading system timelines and the cost of data errors

14 December 2026 · Research for [market positioning #54](https://github.com/vitrixLab/trade/issues/54) · Sources checked 14 December 2026.

## What four weeks can establish

**Our schedule is aggressive against the original plan. No comparable industry testing benchmark was verified.** The [original research plan](https://github.com/vitrixLab/trade/blob/771aa0723430d5a1e94e5c44919a97449f2695c1/docs/QUANT_TRADING_FULL_SWING_RESEARCH.md#17-a-12-week-research-plan) spans 12 weeks. [Issue #2](https://github.com/vitrixLab/trade/issues/2) schedules the first eight weeks of work in four. It explicitly defers the final four weeks of work. Calling this a completed 12-week testing cycle would misstate both scope and readiness.

### Recommended wording

> Our small team has put the first eight weeks of our research plan on a four-week schedule. We’ve cut the initial data audit from two planned weeks to one. Validation and paper-portfolio governance follow the sprint. We can run engineering tasks in parallel, but we cannot observe future sessions in advance. Smaller accounts still need accurate timestamps, complete feeds and realistic costs. The same dollar loss takes a larger share of a smaller account.

The team size is self-described. Comparable staffing and funding figures for vendors and our team are unverified. The account comparison assumes the same dollar loss. Scaling exposure can change the outcome.

### Where the time went

| Original weeks | Scope | Issue #2 |
| --- | --- | --- |
| 1–2 | Foundations, source inventory and data audit | Week 1 |
| 3–4 | Baseline strategies, costs and initial walk-forward results | Week 2 |
| 5–6 | Tail risk, volatility and stress scenarios | Week 3 |
| 7–8 | Options pricing and hedge simulation | Week 4 |
| 9–10 | Validation, multiple testing and regime checks | Post-sprint follow-up |
| 11–12 | Paper portfolio, limits and human review | Post-sprint follow-up |

Source — [§17 at revision 771aa07](https://github.com/vitrixLab/trade/blob/771aa0723430d5a1e94e5c44919a97449f2695c1/docs/QUANT_TRADING_FULL_SWING_RESEARCH.md#17-a-12-week-research-plan) and the [source-plan mapping in #2](https://github.com/vitrixLab/trade/issues/2). The mapping records planned allocations. Completion and test results require separate evidence.

### What to decide at the sprint review

Review the research artifacts, unresolved data defects and reproducibility. [Issue #51](https://github.com/vitrixLab/trade/issues/51) holds historical evaluation pending data admission, time boundaries, cost calculations and walk-forward checks. Report unfinished checks as pending. The [four-week customer pilot in #54](https://github.com/vitrixLab/trade/issues/54) begins after clearance and measures adoption and willingness to pay. It cannot count as strategy testing.

## What the supplied timelines cover

All five supplied pages were opened. Source names link to the originals. Quotations preserve short excerpts. Slashes separate excerpts. Dates are publication dates unless qualified. “Unverified” means the reviewed source did not establish the date or claim.

| Source and date | Type and scope | Exact excerpts | What the figure covers |
| --- | --- | --- | --- |
| [Appinventiv](https://appinventiv.com/trading-software-development-services/) · Modified 12 Feb 2026 | Vendor · Platform PoC | “Minimal proof-of-concept products may reach completion within 4–6 months.” | Full proof of concept. Live-bot time unverified here. See the separate article below. |
| [Appinventiv bot guide](https://appinventiv.com/blog/crypto-trading-bot-development/) · 28 Jan 2026, updated 23 Jul 2026 | Vendor · Live crypto bot | “A live trading bot with risk controls and one exchange integration takes 4–6 months.” | Whole bot build. A separate 3–4 months covers building a basic testing or paper bot. |
| [Magora](https://magora-systems.com/fintech-app-development/) · Reviewed 13 Oct 2026 | Vendor · Regulated fintech | “regulated, integration-heavy fintech products typically £80,000–£120,000 over 5–8 months.” | Whole product, broader fintech. The page also advertises an MVP in 6–8 weeks. |
| [Magora, step 05](https://magora-systems.com/fintech-app-development/) · Reviewed 13 Oct 2026 | Vendor · Generic QA phase | “Testing” / “2 – 3 weeks” | One process step. Coverage of trading data, strategy validation and forward observation is unverified. |
| [Worldnewswire via Wedbush](https://investor.wedbush.com/wedbush/article/worldnewswire-2026-7-22-the-real-cost-of-building-a-stock-trading-platform) · 22 Jul 2026 | Syndicated release · Mid-tier platform | “real-time data, advanced charting, multi-asset support, mobile + web” / “Timeline: 8–12 months.” | Whole platform estimate. |
| [Worldnewswire via Wedbush](https://investor.wedbush.com/wedbush/article/worldnewswire-2026-7-22-the-real-cost-of-building-a-stock-trading-platform) · 22 Jul 2026 | Syndicated release · Enterprise platform | “Enterprise-grade platform” / “Timeline: 12–24 months.” | Whole multi-jurisdiction platform including order management and risk. Standalone engine time unverified. |
| [ScienceSoft](https://www.scnsoft.com/investment/execution-management-system) · 22 Oct 2025, updated 9 Dec 2026 | Vendor · Buy-side execution | “Implementation time: around 9–16 months for core EMS modules.” | Core execution management modules only. Includes implementation work. |
| [Caplin Systems](https://www.caplin.com/business/technology) · Unverified | Vendor · Sell-side stack | “A streamlined approach that slashes time-to-market from the industry norm of 18-24 months to just 3-6 months.” | Time to market versus Caplin’s own products. A custom-only sample and independent norm are unverified. |

### Attribution and limitations

**Worldnewswire** — Treat the Wedbush-hosted item as a syndicated press release. It credits Worldnewswire, a [press-release distributor](https://worldnewswire.net/), and the [same article appears elsewhere](https://markets.chroniclejournal.com/chroniclejournal/article/worldnewswire-2026-7-22-the-real-cost-of-building-a-stock-trading-platform). Wedbush is a host. The original commissioning party and any paid placement are unverified.

**Scope** — The release also projects a single-asset MVP in 4–6 months with 4–6 people. This is a comparison of product tiers. Only the MVP has a team count, so it cannot isolate the effect of headcount or funding.

**Dates** — The Appinventiv service page exposes a modification date. The bot article and ScienceSoft provide publication and modification metadata. Magora dates its review of commercial terms. Caplin’s copyright year cannot date its claim. All are commercial estimates. None supplies a representative sample of validation durations.

## Build time and observation time

### Independent developer accounts

| Source and date | Source type | Scope | Finding or proposed check |
| --- | --- | --- | --- |
| [Parhat](https://parhat.eu/blog/building-100k-a-year-of-iterating-on-an-automated-trading-system) · 4 Jul 2026 | Independent self-report | Paper prototype | A first paper trade and logging worked within days. The author also reports a long pause in development. |
| [Vitoshi](https://vitoshii.substack.com/p/we-built-an-ai-trading-bot-in-2-weeks) · 15 Apr 2026 | Independent self-report | Narrow live bot | Reports two weeks for a single Solana prediction-market bot. No independent review of readiness or outcomes. |
| [Hoiboy](https://www.hoiboy.uk/blogs/building-a-production-grade-trading-system-with-claude-code/) · 9 Apr 2026 | Independent self-report | Broker-linked system | About three months for a spreadsheet MVP and roughly nine months of intensive building overall. Five months refers only to tracked code. |

The accounts describe different products. The authors reported their own timelines without independent verification. A working prototype can appear quickly. No matched comparison of small and institutional teams delivering the same scope was verified.

### How much testing is typical?

| Source and date | Source type | Scope | Finding or proposed check |
| --- | --- | --- | --- |
| [Bailey et al.](https://www.davidhbailey.com/dhbpapers/backtest-pseudo.pdf#page=11) · 1 Apr 2014 | Independent research | History required | Under the model, trying more independent configurations increases the sample needed at a fixed performance threshold. |
| [Kevin Davey](https://kjtradingsystems.com/backtest-series-blog-ep01.html) · Updated 11 Nov 2026 | Practitioner / vendor | Backtest history | Used 19 years across 44 futures markets with walk-forward evaluation and costs. This measures historical coverage. |
| [TradersPost](https://blog.traderspost.io/article/automate-pine-script-v6-strategies-traderspost) · 10 Mar 2026, updated 11 Oct 2026 | Vendor guide | Paper integration | At least two weeks for a specific alert, order and session workflow. This checks the automation path. |
| [Davey, Wiley ch. 14](https://onlinelibrary.wiley.com/doi/10.1002/9781118778944.ch14) · 20 Jun 2014 | Practitioner book | Real-time forward test | Recommends three to six months observing a tested strategy without real money. The chapter text gives the range. |
| [Wiecki et al.](https://community.portfolio123.com/uploads/short-url/9DEW9ugHkJcD07tRSQfgeRcH3t4.pdf#page=13) · 9 Mar 2016 | Platform research | Out-of-sample data | 888 algorithms with at least six months of unseen results. The authors also describe a six-month allocation screen. Simulations used frozen code. |
| [Alpaca](https://alpaca.markets/learn/paper-trading-vs-live-trading-a-data-backed-guide-on-when-to-start-trading-real-money) · 5 Aug 2025 | Broker cohort | Observed behavior | Of API users who traded live in the study window, 67.2% started live. Of the paper-first group, 57.1% went live within 30 days. |

**Reading the differences** — A replay can process years of data faster than real time. Walk-forward testing repeatedly fits on earlier history and evaluates later held-out periods. A real-time forward test waits for new observations. Paper trading describes simulated fills and may be used for a forward test. Adding these windows together can double count the same work.

**Limits** — [Davey’s incubation discussion](https://studylib.net/doc/27516617/building-algorithmic-trading-systems---kevin-j.-davey) is a recommendation. The [Quantopian paper](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2745220) used simulated out-of-sample data. [Alpaca’s cohort](https://alpaca.markets/learn/paper-trading-vs-live-trading-a-data-backed-guide-on-when-to-start-trading-real-money) includes users who traded live between 1 Jun 2024 and 31 May 2025, excluding those who never transitioned. Its 30-day figure measures behavior. Readiness was not assessed. It reports 75.1% and 75.2% for the same 60-day measure, so that figure is excluded.

**Conclusion** — Four weeks exceeds one narrow integration recommendation and falls short of the longer real-time observation recommendation. A universal minimum or typical number of developer weeks for backtesting, verification or forward testing is unverified.

## Three losses and one misleading backtest

The strongest direct evidence concerns a date error in an institutional benchmark. The other cases illustrate how a model can fail even after simulation and how a deployment problem can become a trading loss.

| Source and issue date | Incident period | Financial impact | Root cause or finding |
| --- | --- | --- | --- |
| [Norges Bank Supervisory Council, p. 18](https://www.norges-bank.no/contentassets/ae154c4ad6484d04b290cb7be9639b9a/representantskapet_arsrapport_2023_eng_uu_web_v2.pdf?v=12062024095857#page=18) · 22 Mar 2024 · Primary oversight report | From Dec 2021, discovered 9 Feb 2023 | NOK 984 million estimated loss | Wrong effective date. The bond benchmark used 1 December country weights instead of 1 November. The council attributes the loss to lower returns from this calculation. |
| [SEC, AXA Rosenberg](https://www.sec.gov/files/litigation/admin/2011/33-9181.pdf) · 3 Feb 2011 · Regulatory order | Apr 2007 to 2009, discovered Jun 2009 | US$216,806,864 in client losses | An integration error disabled a key risk input. Simulations missed it, the linking code lacked independent quality control, and correction was delayed after discovery. |
| [SEC, Knight Capital](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf) · 16 Oct 2013 · Regulatory order | 1 Aug 2012 | Over US$460 million in firm losses | An incomplete deployment activated defective legacy logic on one server. The router missed fills and generated unwanted positions. Deployment review and response controls were inadequate. |
| [SEC, F-Squared](https://www.sec.gov/files/litigation/admin/2014/ia-3988.pdf#page=2) · 22 Dec 2014 · Regulatory order | Hypothetical 1 Apr 2001 to 24 Aug 2008 | Trading loss unverified | Signals applied one week early turned a hypothetical $100,000 into an advertised $235,000 versus $138,000 with correct timing. Both end values were simulated. |

### Why the cases matter for this project

**Wrong effective date** — Norway’s [fund manager](https://www.nbim.no/en/news-and-insights/reports/2023/annual-report-2023/web-report-annual-report-2023/) confirms an incorrect data input. The [supervisory report](https://www.norges-bank.no/contentassets/ae154c4ad6484d04b290cb7be9639b9a/representantskapet_arsrapport_2023_eng_uu_web_v2.pdf?v=12062024095857#page=18) gives the case-specific impact. An allocation can look valid and still belong to the wrong date. Recompute benchmark membership and weights from the version available at the cutoff.

**Missed integration defect** — [The AXA order, paragraphs 10–12](https://www.sec.gov/files/litigation/admin/2011/33-9181.pdf), distinguishes testing a risk model from checking its connection to the optimizer. Use a known input where the risk control must change the output, then verify the complete path independently.

**Release control** — [The Knight order, paragraphs 26–27](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf), details weaknesses in deployment and response. Confirm the same reviewed version on every worker, exercise rollback and prove that an interrupted job cannot publish stale results.

**Misleading evidence** — [The F-Squared order, paragraph 3](https://www.sec.gov/files/litigation/admin/2014/ia-3988.pdf#page=2), illustrates what a shift of one week can do to the apparent historical result. Replay the record with the true information date before presenting it.

> These cases establish credible failure mechanisms. They do not establish that four weeks caused any loss, that twelve weeks would have prevented one, or how much this project could lose. The amounts measure different things and should never be summed.

## What must survive a shorter schedule

The codebase covers [Micro Gold and Micro E-mini Nasdaq-100 futures simulation](https://github.com/vitrixLab/trade/blob/771aa0723430d5a1e94e5c44919a97449f2695c1/docs/futures-simulation.md). The following are proposed acceptance checks. The cited sources identify the underlying failure modes. Adapt equity cleaning rules to futures sessions and contract lifecycles.

| Source and date | Source type | Scope | Finding or proposed check |
| --- | --- | --- | --- |
| [Opschoor & Lucas, app. A](https://papers.tinbergen.nl/16069.pdf#page=36) · 29 Jun 2017 | Academic research | Bad ticks | Flag anomalous prices, corrections and time collisions. Preserve raw rows. Reconcile against exchange conditions or another authorized source before dropping an extreme observation. |
| [Databento flags](https://databento.com/docs/conventions/common-fields-enums-types) · Unverified | Feed documentation | Missing data | Check feed sequence gaps and missing bars against sessions, holidays, halts and periods without trades. Mark unresolved intervals unusable for affected calculations. |
| [Databento timestamps](https://databento.com/docs/conventions/common-fields-enums-types) · Unverified | Feed documentation | Time errors | Keep event, receipt, publication and first-usable times distinct. Test clock drift, reordering, session boundaries, daylight saving and date cutoffs. |
| [QuantConnect](https://www.quantconnect.com/docs/v2/writing-algorithms/key-concepts/research-guide) · Unverified | Platform documentation | Survivorship | Rebuild the universe as of each decision. Include delisted assets where relevant. For futures retain expired contracts, actual contract IDs and the dated roll rule. |
| [QuantConnect](https://www.quantconnect.com/docs/v2/writing-algorithms/key-concepts/research-guide) · Unverified | Platform documentation | Look-ahead | Use only data and revisions available by the decision time. Deliberately move a release past the cutoff and verify the earlier decision cannot use it. |

### How long does data verification take?

**Industry duration unverified.** [Issue #2](https://github.com/vitrixLab/trade/issues/2) budgets one week for the initial audit. Treat it as a checkpoint. Record source rights, data version, file hashes, calendar, coverage, exceptions, fixes, independent replay and actual elapsed time. Separate engineering time from provider response and observation time. Repeat affected tests on revisions. Keep unresolved intervals out of evaluation under [#51](https://github.com/vitrixLab/trade/issues/51).

**Rework example** — A [developer’s demo postmortem](https://github.com/djctwo/forex-postmortem) covering January–July 2026 reports that a restart changed 15-minute charts to hourly charts, invalidating weeks of results. This is an unaudited example of lost observations. Time spent fixing the data is unverified.

### US futures expectations, if the system’s role changes

| Source and date | Source type | Scope | Finding or proposed check |
| --- | --- | --- | --- |
| [CME Group](https://www.cmegroup.com/solutions/market-access/globex/develop-to-globex/api-development-requirements-and-assistance.html) · Unverified | Exchange | Globex programs | CME describes certification environments and AutoCert+ conformance checks. Relevant cases include market halts, message sequencing, resets and disconnect recovery. |
| [NFA notice 9046](https://www.nfa.futures.org/rulebooksql/rules.aspx?RuleID=9046&Section=9) · 21 Jun 2002, revised 12 Dec 2006 | Self-regulator | Covered NFA members | Written supervision of automated routing under member control. The notice describes an initial capacity stress test and periodic review, with flexibility for the system and firm. |
| [CFTC Part 38](https://www.cftc.gov/PressRoom/PressReleases/8331-20) · 8 Dec 2020 | Regulator | Designated contract markets | Electronic trading principles address exchange disruptions, pre-trade controls and notification. These are exchange duties. |

[17 CFR §38.251](https://www.law.cornell.edu/cfr/text/17/38.251) addresses designated contract markets. Applicability depends on who operates the system, handles orders and connects to the venue. A simulator alone does not establish any of those roles. Confirm the connection path with the broker and exchange before changing scope. These sources establish no four-week or twelve-week minimum for this project.
