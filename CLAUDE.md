# VerdaSense Clinic (doctor website): project rules for Claude

## Project
- Repo: `~/verdasense-doctor`. Older docs say `~/verdasense-clinic`; it's the same project.
- Product name in all UI: **VerdaSense Clinic**. Never "HealingVision".
- Doctors review patients' wound checks, leave one note per check and view appointments.
  The patient app (Flutter) lives in `~/VerdaSense`; both apps are clients of the same
  Supabase project and never call each other.
- Sources of truth (until moved into this repo):
  - `~/VerdaSense/design/doctor_dashboard_architecture.md` (becomes `ARCHITECTURE.md` here)
  - `~/VerdaSense/design/doctor_dashboard_plan.md` (backend, decisions §3)
  - `~/VerdaSense/design/handover_2026-11-20.md`
- Design source: Stitch project "VerdaSense Clinical Wound Dashboard"
  (`projects/4574284195023507581`), read via the Stitch MCP.

## Phase: planning
- Until I say **"go"**: no files in this repo, no scaffolding, no SQL, no deploys.
- Plan decisions are written into the plan/architecture docs only after I approve them.
- Work through one planning item at a time and stop after each.

## Ask first (never do without my OK)
- Any change in Stitch (theme, screens, hiding or deleting).
- Applying SQL or RLS to Supabase, creating accounts, changing Auth settings.
- Supabase edge functions: writing, changing or deploying (including `list-clinic-events`).
- Repository interfaces in `~/VerdaSense/packages/*_repository` and any patient-app change.
- Layout geometry and image sizing in the app's ReferenceObjectScreen and BoundingBoxScreen.
- `~/WoundSegmenter`: read-only reference; never edit or push it, never open env or secret files.
- `.env` files, API keys, Vercel environment variables. Only the publishable Supabase key
  ever goes in the website; the secret key never does.
- Adding a dependency (state the reason), committing or pushing.

## Domain rules (handover §3)
- Area = `total_pixels / pixelsPerCm²`, ported from the app's `lib/measurement` with the same
  test cases. `wounds.wound_area_cm2` is never written and must never be used.
- Trend copy is only: "Getting smaller", "No clear change", "Getting larger",
  "Not enough checks yet" (`AreaTrendBadge`). Whether there are enough checks comes only
  from the ported `area_trend_rules`. No other trend wording, no rule numbers in the UI.
- "Total reduction" is the named `totalReduction` rule (baseline = earliest calibrated check
  of the latest run). Tissue change is in percentage points ("+35 pts"), never "%".
- Tissue colours: granulation `#DC2626`, slough `#FACC15` (edge `#A16207`), necrotic
  `#1E293B`; always next to a text label. No text inside bar segments.
- No patient ID or MRN anywhere. Search patients by name only.
- Doctor names are "Dr. " + display name from data; hide the line when missing.
- Every current RLS policy is "own rows only": a signed-in doctor sees nothing until plan §4
  is applied. RLS is the real boundary; the website only adds checks.
- Clinic slots are hourly 9:00–16:00 Malaysia time (`Asia/Kuala_Lumpur`).
- Live updates: `Toast` with a "View" action only; never reflow the page under the doctor.
- v1 scope: no booking, no Reschedule/Cancel, no appointment search/filter, no roster
  filter; calendar sync shown only as an error state.

## Stitch freshness
- Before building a screen, fetch it fresh from the Stitch MCP and name the screen.
- Build follows the rules, not Stitch: check architecture §11 (known deviations) and never
  build from the hidden screens in §12.

## Code rules (summary; ARCHITECTURE.md is the full version)
- Layers: `app/` → `features/` → `components/` → `lib/`, `styles/`; data only in `data/`.
- Shared components are presentational: plain props, no fetching, no sample data.
  Sample data lives only in `app/dev/` (gallery) and tests, and uses neutral demo values:
  no real clinics (e.g. UMMC), no real-looking emails or phone numbers.
- Design tokens only (`styles/tokens.ts`); no arbitrary Tailwind values. Body text ≥ 14px,
  captions ≥ 12px. Never colour alone for status.
- "—" only for missing numbers; missing names, dates or text hide their line.
- No patient data in logs, analytics or error reports.

## Every step (after "go")
- Run lint, type-check and tests; no new errors or warnings.
- Stop after each screen or batch of components and summarise: files changed, components
  used/created, anything that doesn't match Stitch.
- Never commit unless I ask. Conventional subject (feat/fix/refactor/docs/test/chore),
  ~50 chars, then at most 5 short bullets.
