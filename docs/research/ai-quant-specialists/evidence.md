# Trading psychology evidence register

**Reviewed 12 December 2026.** This targeted review asks what to test when adding character progression to financial research. The source set comprises ten primary behavioral studies, one quantitative methods paper, a scholarly book, two ISO editions and formal convention records. The paper links resolve by DOI. Repository records establish implementation status in the [architecture note](architecture.md).

The studies support testing for unintended risk incentives. Whether a private, optional character improves evidence review in Trade remains **unknown**. The proposed responses below are product hypotheses. This review used publisher records, abstracts and accessible paper text. It did not pool effects or reproduce the studies.

## Incentives and risk-taking

| ID and primary source | Sample, method and reported result | Limits and design response |
| --- | --- | --- |
| G1 · Chapkovski, Khapko & Zoican, *Trading Gamification and Investor Behavior*, Management Science, online 2024. [DOI 10.1287/mnsc.2022.02650](https://doi.org/10.1287/mnsc.2022.02650) | A randomized online trading experiment found a 5.17% average volume increase with celebratory features. Participant selection explained much of the difference between platforms. | Users who choose a character may differ before exposure. Randomize the offer among consenting participants and preserve the original allocation in analysis. |
| G2 · Hüller, Reimann & Warren, *When Financial Platforms Become Gamified, Consumers’ Risk Preferences Change*, 2023. [DOI 10.1086/726431](https://doi.org/10.1086/726431) | Six experiments with 3,766 participants linked game elements to riskier investment choices. Pursuing a win supplied an additional motive. | Tasks and mechanics differ from a research review. Compare the same cases in plain and character modes. Preserve credit for justified abstention. |
| G3 · Chapkovski, Khapko & Zoican, *Gamified risk-taking*, 2025. [DOI 10.1016/j.jbef.2025.101049](https://doi.org/10.1016/j.jbef.2025.101049) | In an online experiment, 605 participants from four countries traded a virtual asset. Prompts rewarding holding amplified risk-taking, especially during high volatility. | The intervention targeted holding. Check whether prompts encourage staying after an invalidation trigger, including when the participant has little experience. |
| G4 · Kirchler, Lindner & Weitzel, *Rankings and Risk-Taking in the Finance Industry*, 2018. [DOI 10.1111/jofi.12701](https://doi.org/10.1111/jofi.12701) | Experiments with 657 finance professionals and 432 students found that ranking and tournament incentives increased risk-taking among lagging professionals. Students responded differently. | Group effects vary. Keep progress individual and exclude competition over returns, including in Enterprise workspaces. |

## Trading behavior and costs

| ID and primary source | Sample, method and reported result | Limits and design response |
| --- | --- | --- |
| T1 · Odean, *Are Investors Reluctant to Realize Their Losses?*, 1998. [DOI 10.1111/0022-1082.00072](https://doi.org/10.1111/0022-1082.00072) | Records from 10,000 brokerage accounts showed greater willingness to realize gains than losses. | An observed sale can have tax or portfolio motives. Ask the same evidence question after gains and losses. Avoid attributing a motive to a user. |
| T2 · Barber & Odean, *Trading Is Hazardous to Your Wealth*, 2000. [DOI 10.1111/0022-1082.00226](https://doi.org/10.1111/0022-1082.00226) | Among 66,465 brokerage households studied over 1991–96, the most active group earned 11.4% annually against a 17.9% market return. | The sample reflects a particular period and cost structure. Track avoidable simulated turnover and require a full-order cost reconciliation. Never transplant these returns into projections. |
| T3 · Lo, Repin & Steenbarger, *Fear and Greed in Financial Markets*, 2005. [DOI 10.1257/000282805774670095](https://doi.org/10.1257/000282805774670095) · [AEA Annual Meeting record](https://www.aeaweb.org/conference/2005/2005papers.php) | Surveys of 80 day traders associated stronger emotional reactions with poorer performance. The personality inventory yielded no distinctive trader profile. | Small, specialized, observational sample. Offer optional reflection without personality scoring. The meeting presentation and published paper count as one study. |

## Preferences and automation

| ID and primary source | Sample, method and reported result | Limits and design response |
| --- | --- | --- |
| P1 · Grable & Lytton, *Financial risk tolerance revisited*, 1999. [DOI 10.1016/S1057-0810(99)00041-4](https://doi.org/10.1016/S1057-0810%2899%2900041-4) | Multistage questionnaire development examined the reliability and validity of a 13-item financial risk-tolerance instrument. | A single style choice cannot substitute for instrument validation. Keep willingness, capacity, horizon and restrictions distinct. Trade’s proposed prompts have no validated score. |
| P2 · Guiso, Sapienza & Zingales, *Time varying risk aversion*, 2018. [DOI 10.1016/j.jfineco.2018.02.007](https://doi.org/10.1016/j.jfineco.2018.02.007) | Repeated surveys and portfolio observations of an Italian bank’s clients found higher measured risk aversion after the 2008 crisis. | A population shift cannot establish a particular member’s preference. Version profile changes, show the last confirmation date and request explicit reconfirmation. |
| P3 · D’Acunto, Prabhala & Rossi, *The Promises and Pitfalls of Robo-Advising*, 2019. [DOI 10.1093/rfs/hhz014](https://doi.org/10.1093/rfs/hhz014) | Portfolio behavior after adoption varied by initial diversification. Already diversified adopters traded more. | Adopters differed from other investors and the tool constructed portfolios. Evaluate comprehension and harmful choices in Trade’s research setting before claiming a benefit. |

## Methods and governance

| ID | Authority | Use and limit |
| --- | --- | --- |
| Q1 | Rockafellar & Uryasev, *Conditional value-at-risk for general loss distributions*, 2002. [DOI 10.1016/S0378-4266(02)00271-6](https://doi.org/10.1016/S0378-4266%2802%2900271-6) | Allocate exactly the specified probability mass to the worst tail, including a fractional boundary observation when needed. The pilot’s loss limits are synthetic examples. |
| B1 | Shefrin, *Beyond Greed and Fear*, Oxford University Press, 2002 print edition. [ISBN 9780195161212](https://academic.oup.com/book/27607) | Use overconfidence, emotion and heuristics as possible discussion topics. This synthesis supplies context for the coach. |
| S1 | [ISO 9241-210:2019](https://www.iso.org/standard/77520.html) | Human-centred design reference for usability, accessibility and testing with representative members. |
| S2 | [ISO/IEC 23894:2023](https://www.iso.org/standard/77304.html) | AI risk management guidance for hazard ownership, monitoring, review and response. Conformance has yet to be assessed. |
| C1 | Council of Europe, [Convention 108, ETS 108, articles 5 and 8](https://rm.coe.int/1680078b37) | Design reference for limited collection, data quality and access. Article 8(c) addresses correction or erasure where processing conflicts with domestic law implementing the principles in articles 5 and 6. Review applicability and retention periods for each rollout. |

## Review and revision

Use the IDs above to trace [review cases](review-cases.csv). Agent 2 checks that each cited population and observation supports the statement. Agent 3 checks effect units, alternative explanations and the proposed risk response. Record corrections with the source edition, affected case, reviewer, date and replacement wording in [#42](https://github.com/vitrixLab/trade/issues/42). A finding about real behavior in Trade requires new evidence under the [pilot protocol](pilot.md).
