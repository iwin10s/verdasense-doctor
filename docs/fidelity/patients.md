# Patients: fidelity (architecture §2.12)

Captured 21 Nov 2026 in Chrome against `npm run dev:sample` (owner's
machine), 1280px wide. The window can't be taller than 747px on this screen,
so each image compares the same 1280 × 747 region: the Stitch frame
(1280 × 1024, downscaled from 2×) cropped to its top 747px, and the built
page at the top of the scroll. `patients-bottom.png` compares the bottom of
the Stitch frame with the built page scrolled to the end. The dev-only
sample tools (`?tools=0`) and the Next.js dev badge are hidden. The loading
state was captured with animations switched off (the skeleton pulses).

| Image | Stitch screen | Built URL |
|---|---|---|
| `patients.png`, `patients-bottom.png` | Patients | `/patients` |
| `patients-search-no-matches.png` | Patients – Search No Matches | `/patients?q=Xu` |
| `patients-empty.png` | Patients – Empty State | `/patients?sample=empty` |
| `patients-loading.png` | Patients – Loading State | `/patients?sample=loading` |
| `patients-error.png` | Patients – Error State | `/patients?sample=error` |
| `patients-live-update.png` | Patients – Real-time Update Toast | `/patients?fire=1` |
| `patients-1024.png` | – (layout check) | `/patients` in a 1024px frame |

## Differences and reasons

### Every state

| # | Difference | Reason |
|---|---|---|
| 1 | Sidebar has no logo image | Logo asset not supplied when captured — **Since 22 Nov 2026** the sidebar shows the owner's logo (`public/logo/logo.webp`); these images were captured before it and not retaken (the screen now allows only 1280 × 691; see `patient-notes.png` for the logo) |
| 2 | Icons are lucide, not Material Symbols | Architecture §1: one icon set (`lucide-react`) |
| 3 | Signed-in doctor "Dr. Aria / Wound care" with initials, not "Dr. Saw / Wound Care" with a photo | Sample signed-in doctor, neutral demo data (§2.2, CLAUDE.md) |
| 4 | Sidebar footer visible at the bottom of the capture | Capture height 747px (Stitch frame 1024px); same layout, sidebar pinned to the window |
| 5 | No "Filter: Active Clinic Roster" | §11 "Patients (all states)": not built (§10) |
| 6 | Search placeholder "Search patients by name" in every state (Stitch's state screens say "Search by name") | Copy from the main Stitch Patients screen; one label in `copy.ts` (§2.11) |

### List (`patients.png`, `patients-bottom.png`)

| # | Difference | Reason |
|---|---|---|
| 7 | 9 patients (not 24); different names, sites, areas, dates; pages 1–2 | Sample data = §13 scenarios S1–S8 + one patient without checks (§2.2) |
| 8 | All dates "21 Nov 2026" | Sample data is relative to today (§2.2 Clock) |
| 9 | Date format "9 Oct" style (no leading zero) | `lib/format` = the app's formatters (§2.4) |
| 10 | Avatars all the same tonal style (Stitch alternates blue/grey) | One Avatar token style; Stitch's colour carries no meaning (§2.5) |
| 11 | "None" in `secondary` (#64748B), Stitch #94A3B8 | Contrast: #94A3B8 is 2.6:1 on white (batch 3 review); token `text-secondary` (§2.5) |
| 12 | "Getting larger" chip text 14px (Stitch 12px) | `AreaTrendBadge` uses one type token, `label-md` (§2.5) |
| 13 | Column widths and which cells wrap differ ("Not enough checks yet", "approx. 11,440 px²" wrap; Stitch wraps "Latest area" and long names) | Same table rule (cells wrap); different sample text lengths |
| 14 | Box and px² areas read "approx. … cm²/px²" | §13 / §2.4: box areas are approximate; number and unit kept together (U+00A0) |

### Search no matches

| # | Difference | Reason |
|---|---|---|
| 15 | Query "Xu" (not "Tan") | "Tan" matches a sample patient (Daniel Tan) |
| 16 | Message "Check the spelling, or try another part of the name." (no MRN) | §11 "Patients – Search No Matches" |
| 16a | Empty and no-matches messages: icon circle 64px and 64px padding (Stitch: 56px circle and 80px padding when empty; 64px and 64px for no matches), so the empty card ends ~20px higher | Spacing tokens `thumb-md` (64) and `3xl` (64); no 56 or 80 token (§2.5) |

### Empty, Loading, Error

| # | Difference | Reason |
|---|---|---|
| 17 | Loading: header "Wound size trend" (Stitch "Healing Trend") | §11 "Patients – Loading State" |
| 18 | Loading: skeleton bars in token colours (Stitch slate-200) | Tokens only (`surface-subtle`, §2.5) |
| 18a | Loading: bars fill their column and the trend bar isn't pill-shaped (Stitch: varied widths, rounded pill) | `Skeleton` text shape is full-width with the `md` radius (§4.1 Skeleton shapes) |
| 18b | Loading: page-button placeholders 64 / 40 / 40 / 40 / 64px (Stitch ~80 / 28 / 28 / 28 / 64) | Built buttons are 40px targets (`touch`) and the token widths (§2.5) |
| 19 | Error: title 20px (Stitch 18px) | `StateView` title uses `headline-sm`; no 18px type token (§2.5) |
| 19a | Error: Retry button lighter blue | Primary is `#2563EB`, never Stitch's `#004ac6` (§2.5; plan §3 decision 29; §11 "primary still #004ac6") |

### Real-time update

| # | Difference | Reason |
|---|---|---|
| 20 | Toast top-right ("New check from Lim Mei Ying · Head" + View), not a pill beside the title | §11 "Patients – Real-time Update Toast" (§2.9) |
| 21 | "New check" (Stitch "New record") | §11 "Records" → "Checks" wording |
| 22 | Name and site in the Toast | **Open: owner decision** (architecture §2.9 example is "New check · View") |
| 23 | Column "Wound size trend" and the four trend labels (Stitch "Healing Trend", "Decreasing / Stable / Increasing") | §11 "Patients – Real-time Update Toast"; §2.4 |
| 24 | No search field or avatar in the top bar (only on this Stitch screen) | Follows the main Patients screen; one search per screen |
| 25 | Lim Mei Ying moves to the top with 4.0 cm² | The live update applied in place (§2.9); Stitch shows the pill only |

## 1024px layout check

All six states in a 1024px-wide frame: no page overflow, no sideways table
scroll, no truncated text (sidebar name and specialty included), the Toast
inside the window. `patients-1024.png` is the list in that frame (the left
1024px of the capture). Found and fixed during
this check: `min-w-0` compiled to nothing (spacing reset) so the page
overflowed by 196px; the table then needed 196px, then 64px, then 49px of
sideways scroll until long cells could wrap (trend badges at narrow widths,
area number and unit kept together).
