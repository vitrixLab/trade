# Global Markets chart views

[Development issue #127](https://github.com/vitrixLab/trade/issues/127) · [Parent #121](https://github.com/vitrixLab/trade/issues/121) · [Navigation checks #124](https://github.com/vitrixLab/trade/issues/124)

## GM-01. Shared view controls

Keep the three existing sections. Place a labeled view selector beside the results, after the filters. Show only choices supported by the current dataset. Start GDP with horizontal bars and keep the current equity table accessible. Preserve section, year, filters, ranking, page and compared IDs through view changes and browser history. Validate URL values. Keep manual calculator inputs out of shared links.

Use native controls and a visible selected state. Expanded view must restore focus to its opener on Escape or Close. Render exact values, units, observation dates and source links outside hover interactions. Reuse the existing financial card texture without placing patterns behind chart labels. Render static controls immediately.

## GM-02. GDP

The baseline covers 40 selected economies for 2023–2025. Keep eight rows per ranking page. Columns compare the visible results on a zero baseline. Trends show up to five selected economies across all three annual observations. Retain comparison selections across pages. Label treemap coverage and denominator explicitly, especially when filtered. These are current USD values and ranks within the selection.

## GM-03. Equities

Use the 2025 snapshot of 27 economies. Group market capitalization and annual trading value by economy. For bubbles, use separate labeled axes for the two measures and avoid encoding an unrelated third measure. Use area for the chosen treemap metric. Exclude missing measurements from affected marks, disclose omissions and retain N/A in the table. Keep Dow Jones Industrial Average, NASDAQ-100 and S&P 500 ahead of the exchange directory.

## GM-04. Dollar basket

Use the calculator's six existing currency pairs. Display absolute weights in the donut and preserve signed powers for calculations. For sensitivity, vary one rate while holding the others fixed. For the waterfall, compare example rates to edited rates. Document the substitution order and reconcile the total with the calculator before rounding. Label scenarios as illustrative. Invalid inputs must suppress stale results.

## GM-05. Data and usage gates

Defer the geographic view until map data and reuse rights are verified. Defer index histories until dated series, units, time zones, licensing and missing-period handling are confirmed. Add provider, software and artwork credits to Terms as applicable. Do not interpolate an index history from a snapshot.

## GM-06. Review checklist

1. Compare every plotted value with the source record and accessible table, including ties, absent data, empty results and one result.
2. Change views on a filtered second page, open expanded view, close it, navigate away and return. Confirm selection, focus and scroll position.
3. Exercise keyboard-only navigation, screen readers, reduced motion, forced colors, touch, 320 CSS pixels and zoom. Use non-color cues and meaningful chart summaries.
4. Run build, lint and browser tests. Attach evidence to #127 with the tested revision, fixtures and limitations. Keep human acceptance separate from automated checks.

## AAP v1.2.2

The identifiers above map to #127. This plan records intended work only. No implementation, validation result or approval is claimed.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "GM-PLAN-127",
  "title": "Global Markets chart views",
  "description": "Plan and acceptance criteria GM-01 through GM-06 for issue #127.",
  "type": "work_package",
  "lifecycle_status": "DRAFT",
  "claim_status": "PLANNED",
  "revision": "3ac3df28082e0f9a47c8514f67b1ec2dea4dea38",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/127",
    "authority": "ORIGINATING",
    "persistence_class": "P3"
  },
  "relationships": [
    {
      "type": "references",
      "target_id": "https://github.com/vitrixLab/trade/issues/121"
    }
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-24T14:35:54Z"
}
```
