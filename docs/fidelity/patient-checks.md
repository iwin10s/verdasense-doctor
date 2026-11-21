# Patient detail · Checks tab: fidelity (architecture §2.12)

Captured 21 Nov 2026 in Chrome against `npm run dev:sample`, 1280px wide,
in the same 1280 × 747 regions as `patients.md` (Stitch frame 1280 × 1024,
downscaled from 2×, cropped to the top or the bottom 747px). The sample tools
(`?tools=0`) and the Next.js dev badge are hidden. Stitch screens were fetched
fresh from the MCP before building: **Patient Detail - Wing Teng**
(`1d02921c…`, not the hidden `7c1e0c41`) and **Patient Detail - No Tissue
Result** (`fa08d876…`).

| Image | Stitch screen | Built URL |
|---|---|---|
| `patient-checks.png`, `patient-checks-bottom.png` | Patient Detail - Wing Teng | `/patients/p-aisyah` (S1 Left leg) |
| `patient-checks-no-tissue.png`, `patient-checks-no-tissue-bottom.png` | Patient Detail - No Tissue Result | `/patients/p-nadia` (S8, box-only latest check) |
| `patient-checks-live-update.png` | – (no patient-detail live screen; §2.9) | `/patients/p-lim?fire=1` |
| `patient-checks-no-checks.png` | – | `/patients/p-ben` |
| `patient-checks-not-found.png` | – | `/patients/p-nobody` |
| `patient-checks-error.png` | – | `/patients/p-aisyah?sample=error` |
| `patient-checks-loading.png` | – (animation off) | `/patients/p-aisyah?sample=loading` |
| `patient-checks-1024.png` | – (layout check) | `/patients/p-aisyah` in a 1024px frame |

Note: Stitch's screenshot of "Wing Teng" doesn't render its checks list or the
selected wound-site chip (blank areas, top-left of the image). The served HTML
has both (360px list, five rows); the list is compared with "No Tissue Result",
which renders it.

## Differences and reasons

### Every state (same as Patients)

| # | Difference | Reason |
|---|---|---|
| 1 | No sidebar logo; lucide icons; "Dr. Aria / Wound care" with initials | Patients #1–3: logo used once `public/logo.svg` exists; §1 one icon set; sample doctor (§2.2) — **Since 22 Nov 2026** the sidebar shows the owner's logo (`public/logo/logo.webp`); these images were captured before it and not retaken (the screen now allows only 1280 × 691; see `patient-notes.png` for the logo) |
| 2 | Sidebar footer visible | Capture height 747px (Patients #4) |

### Header, site chips, tabs

| # | Difference | Reason |
|---|---|---|
| 3 | Header meta "14 Mar 1981" only (Stitch "15 May 2004 · 011-5992 4260 · UMMC") | §11 "UMMC" row: data only, no clinic in the strip; sample patient has no phone, and missing parts hide (CLAUDE.md) |
| 4 | Selected site chip filled primary, no dot (Stitch tonal fill + primary border, dot in Wing Teng) | §11 "Patient Detail (all tabs)" chip row; plan §3 decision 30 |
| 5 | Chips read "Left leg (6 checks)" / "Unnamed wound (2 checks)" (Stitch mixes "(5 checks)" and "(2)") | One label format (`siteOptions`, §2.11); "Default Wound" shows as "Unnamed wound" (`woundSiteLabel`, §2.4) |
| 6 | Tab "Checks" (Stitch "Records") | §11 "tab Records" row |
| 7 | "Patient profile" button white with border (No Tissue Result: tonal fill) | Follows Wing Teng, the main screen; `Button` secondary variant |

### Checks list

| # | Difference | Reason |
|---|---|---|
| 8 | Placeholder thumbnails and images (pink ellipse), not photos | Sample data: neutral placeholder SVGs from tokens (§2.2); real photos come from signed URLs |
| 9 | Different dates, times, areas and tissue summaries ("Granulation 65%" down to 35% on older checks); six checks | Sample data = §13 S1 / S8 on shifted timelines, tissue varying per check (added for the Progress tab) and notes on two older S1 checks (added for the Notes tab, so those rows read "Note added · Dr. Aria / Dr. Ben"); `patient-checks.png` and `-bottom.png` recaptured after each; times relative to now (§2.2 Clock) |
| 10 | "Granulation 65%" in neutral text (Wing Teng: selected row in success green) | §11 "Granulation 65% in success green" row |
| 11 | Review chip under the area on every row (No Tissue Result: chip top-right, tissue summary below it) | One `CheckListRow` layout, as in Wing Teng (the main screen) |
| 12 | "Note added · Dr. Aria" (Stitch "Note added") | Doctor name from data (CLAUDE.md "Dr. " + display name) |
| 13 | Review chip text 12px (Stitch 11px) | §11 "review chips 11px" row (captions ≥ 12px) |
| 14 | Box area "approx. 13.0 cm²" (No Tissue Result "18.4 cm²") | §13 S8: box areas are approximate (§2.4) |

### Selected check

| # | Difference | Reason |
|---|---|---|
| 15 | No-tissue check: Photo selected, Outline and Tissue map disabled (Stitch: Outline selected, Tissue map disabled) | S8's latest check is box-only, so it has no AI outline either (§13); unavailable views are shown disabled, as Stitch does for Tissue map |
| 16 | No delta chip on the no-tissue check (Stitch "↓ 2.1 cm² since 7 Oct") | §13 S8: no delta across a method change (box after mask) |
| 17 | Info box text "…for this check." (Stitch "…for this record.") | §11 "Records" → "Checks" wording |
| 18 | Image frame background `surface-subtle` around the placeholder | Placeholder SVG (#8); a photo fills the frame (`object-cover`) |
| 19 | Delta "↓ 1.6 cm² since 13 Nov" (Stitch "↓ 2.1 cm² since 7 Oct") | §13 S1 value (FR_WMO_03), date from the shifted sample timeline |

### States without a Stitch screen

| # | State | Built from |
|---|---|---|
| 20 | Live check | §2.9 + plan §3 decision 33: in-place update, Toast "New check from Lim Mei Ying · Head" + View; the selected check (4.2 cm²) stays selected, the new 4.0 cm² check appears on top |
| 21 | No checks yet | `StateView` lg (as Patients empty) under the header; no chips or tabs |
| 22 | Patient not found / error | `StateView` page layout with "Back to patients" (text action) / Retry, like Patients error |
| 23 | Loading | `Skeleton` shapes in the real layout: breadcrumb, header, 360px list, panel |

## 1024px layout check

S1, S6, S7, S8, no-checks and live: no page overflow, no sideways scroll, the
list stays 360px and the panel narrows. Found and fixed: the three-column
tissue legend overlapped at 1024px ("65%" over the Slough dot), so it is three
columns only from 1280px (`xl:`) and wraps below. `patient-checks-1024.png`
is the left 1024px of the capture.
