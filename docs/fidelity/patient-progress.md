# Patient detail · Progress tab: fidelity (architecture §2.12)

Captured 21 Nov 2026 in Chrome against `npm run dev:sample`, 1280px wide,
in 1280 × 747 regions as in `patients.md` (Stitch frames downscaled from 2×:
Progress Tab 1280 × 1216, Head Wound 1280 × 1135, cropped to the top or the
bottom 747px). Sample tools (`?tools=0`) and the dev badge are hidden. Stitch
screens fetched fresh before building: **Patient Detail - Progress Tab**
(`f5fc455b…`) and **Patient Detail - Progress Tab (Head Wound)**
(`3c9775fd…`).

| Image | Stitch screen | Built URL |
|---|---|---|
| `patient-progress.png`, `patient-progress-bottom.png` | Progress Tab | `/patients/p-aisyah?tab=progress` (S1 Left leg) |
| `patient-progress-one-check.png`, `patient-progress-one-check-bottom.png` | Progress Tab (Head Wound) | `/patients/p-lim?tab=progress` (S4, one check) |
| `patient-progress-no-tissue.png` | – | `/patients/p-nadia?tab=progress` (S8: method change, latest without tissue) |
| `patient-progress-live-update.png` | – (Stitch shows an InfoBanner; §11) | `/patients/p-lim?tab=progress&fire=1` |
| `patient-progress-1024.png` | – (layout check) | `/patients/p-aisyah?tab=progress` in a 1024px frame |

Stitch's Progress Tab screenshot shows mis-encoded characters ("cmÂ²",
"â†“", "Â·"); the served HTML has "cm²", "↓", "·". Read as the HTML.

## Differences and reasons

### Every state (same as Patients / Checks)

| # | Difference | Reason |
|---|---|---|
| 1 | No sidebar logo; lucide icons; sample doctor; header without phone | Patients #1–3, Checks #3 — **Since 22 Nov 2026** the sidebar shows the owner's logo (`public/logo/logo.webp`); these images were captured before it and not retaken (the screen now allows only 1280 × 691; see `patient-notes.png` for the logo) |
| 2 | Selected site chip filled primary; chip labels "(n checks)"; tab "Checks" | Checks #4–6 (§11) |
| 3 | "Patient profile" button (Head Wound: "View only" badge) | §11 "View only badge" row; §10 |

### Summary strip

| # | Difference | Reason |
|---|---|---|
| 4 | "Wound size trend" / "Not enough checks yet" (Head Wound: "Healing trend" / "Not enough data") | §11 Head Wound row; §2.4 four labels only |
| 5 | No sub-line under the trend (Stitch "Based on the last 3 checks", "Requires at least 2 records…") | §11: dropped; no rule numbers (§2.4) |
| 6 | Trend icon is the `AreaTrendBadge` icon (trending-down / clock), not an arrow or a dash | One trend component (§2.4); `lg` size added for this headline |
| 7 | Area "25.2 cm² → 16.8 cm²" with the unit on both sides; no "(↓ 8.4 cm²)" chip | `formatArea` per value (each side can be approx.); the change is shown as "Change since" (#8) |
| 8 | "Change since 16 Oct: ↓ 33.3% smaller" (Stitch "Total reduction 33.3%") | §11 "Total reduction" row; `changeSinceBaseline` + `formatChangeSince` |
| 9 | One check: "Change since first check: —" (Stitch "Baseline" chip + "Initial assessment capture") | §2.4: "—" without a real trend; the change line replaces the caption in every state |
| 10 | "Checks tracked", "1 check" (Head Wound: "Records tracked", "1 record") | §11 "Records" → "Checks" |
| 11 | Dates, areas, six checks from 16 Oct (Stitch from 16 Sep) | Sample data = §13 on shifted timelines (§2.2 Clock) |

### Wound area chart

| # | Difference | Reason |
|---|---|---|
| 12 | No "↓ 33.3% overall" chip (Head Wound: "Baseline measurement" chip) | §11 "↓ 33.3% overall" row; the change is in the summary |
| 13 | "Latest: 16.8 cm² · 20 Nov 2026" line and "cm²" axis label above the chart | `WoundSizeChart` (app parity): the latest value is also written as text, never shown by size alone |
| 14 | Y axis from 0 (Stitch 10–30) | `WoundSizeChart` mirrors the app's `niceAxis` (y starts at 0) |
| 15 | One check: note "One check so far. The line appears after the next check." under the chart (Stitch overlay "Trend appears after 2 or more records.") | `WoundSizeChart` one-check state; §11 Head Wound row (no rule numbers, no other trend wording) |
| 27 | Latest x-axis date in plain axis text (Stitch: "20 Oct" bold in primary) | `WoundSizeChart` (app parity) marks the newest check by a bigger point and the "Latest: …" text line, so it isn't shown by colour or weight alone; all axis ticks share one style |
| 28 | One check: x-axis label "21 Nov" (Head Wound: "14 Oct 2026") | `WoundSizeChart` axis ticks use `formatDayMonth` in every state (app parity, §2.4 formatters); the full date is in the "Latest: …" line |

### Tissue composition

| # | Difference | Reason |
|---|---|---|
| 16 | Legend under the title, 14px (Stitch 12px, right of the title) | `TissueLegend` uses `body-sm` (body text ≥ 14px); at that size it wraps under the title |
| 17 | Percentages "65% · 25% · 10%" in body text (Stitch red / `#d97706` / dark) | §11 "slough % in #d97706" row: tissue tokens only; never colour alone |
| 18 | Head Wound: no text inside the bar segments | §11 Head Wound "percentages inside bar segments" row |
| 19 | Slough dot with the `#A16207` edge | §11 "slough legend dot without edge" row |
| 20 | Footer "Granulation +30 pts since 16 Oct" with an info icon in neutral text (Stitch green check "Granulation increased by +35% since baseline") | §11 "+35 pts" row (`formatTissueChange`); value from the sample's tissue (35 → 65) |
| 21 | One check: "Tissue change appears after the next check with a tissue result." and no "Auto-segmented" | §2.4: no other trend wording ("composition trend"); the tissue result is labelled "AI-generated" where it is shown in full (Checks tab, as in Stitch Wing Teng), so no second AI label here |
| 22 | Rows tagged from data: "(Latest)" only on the site's latest check, "(Baseline)" on the first with tissue | S8's latest check has no tissue, so no older row is called latest |

### Tissue map timeline

| # | Difference | Reason |
|---|---|---|
| 23 | `TissueLegend` under the title | §11 "tissue-map timeline without a legend" row |
| 29 | Count "1 serial check" (Head Wound: "1 serial capture") | §11 "Records" → "Checks" wording: one word for a patient upload everywhere ("6 serial checks" as on the Progress Tab screen) |
| 24 | Placeholder tissue maps (coloured ellipses), not photos with an outline | Sample data: neutral placeholder SVGs from tokens (§2.2) |
| 25 | S8: the latest check shows "Tissue unavailable" | FR_HEA_02: checks without a tissue image are marked |

### Live update

| # | Difference | Reason |
|---|---|---|
| 26 | Toast "New check from Lim Mei Ying · Head" + View, top right; no InfoBanner above the content; the new point, tissue row and timeline item appear in place | §11 "live update as an InfoBanner" row; §2.9; plan §3 decision 33 |

## 1024px layout check

S1, S4, S6, S7 and S8 in a 1024px frame: no page overflow and nothing
clipped. The two cards stay side by side (`lg`) and the timeline keeps six
columns. Found and fixed: the summary wrapped "↓" away from "33.3% smaller"
and "→" away from the latest area. The change value now doesn't wrap, and
U+00A0 keeps the arrow with the latest area. `patient-progress-1024.png` is
the left 1024px of the capture.
