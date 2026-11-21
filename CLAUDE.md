# VerdaSense Clinic (doctor website): project rules for Claude

## Scope
- Goal: build the VerdaSense Clinic doctor website per architecture §9, one stage at a time.
  Nothing outside the current stage.
- Write only in `~/verdasense-doctor` and `~/VerdaSense/design/*.md`.
- `~/VerdaSense` (everything else): read-only. `~/WoundSegmenter`: no access.
- If a task seems to need anything else, stop and ask me.
- Enforced by `.claude/settings.json` (permissions + Bash sandbox) and the PreToolUse hook
  `.claude/hooks/guard-paths.sh` (tests: `./.claude/hooks/test-guard-paths.sh`).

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

## Phase: build (since 21 Nov 2026)
- Follow the build order in architecture §9; stop only at the gates in Advisor loop.
- Still no SQL applied to Supabase and no deploys without my OK (see Ask first).
- New plan decisions go into the plan/architecture docs only after I approve them.

## Ask first (never do without my OK)
- Any change in Stitch (theme, screens, hiding or deleting).
- Applying SQL or RLS to Supabase, creating accounts, changing Auth settings.
- Supabase edge functions: writing, changing or deploying (including `list-clinic-events`).
- Repository interfaces in `~/VerdaSense/packages/*_repository` and any patient-app change.
- Layout geometry and image sizing in the app's ReferenceObjectScreen and BoundingBoxScreen.
- `~/WoundSegmenter`: no access (see Scope).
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
- Live updates apply in place within 5 s, announced by a `Toast` ("New check · View").
  Never change the doctor's context: selected check, open side panel, a note being written.
- v1 scope: no booking, no Reschedule/Cancel, no appointment search/filter, no roster
  filter; calendar sync shown only as an error state.

## Stitch freshness and fidelity
- Before building a screen, fetch it fresh from the Stitch MCP (read only) and name the screen.
- Stitch is the visual source for layout, spacing, hierarchy, component look and copy.
  Match it closely. Deviate only for the known deviations in architecture §11 and the
  token rules (§2.5); never build from the hidden screens in §12.
- For every screen built: screenshot the Stitch screen and the built page at the same
  width (1280px, the Stitch desktop frame), save them side by side as
  `docs/fidelity/<screen>.png`, and list every visible difference with its reason
  (a §11 item or a token rule) in the stop summary, with the image path.
  Any difference without a reason is a bug: fix it before calling the screen done.
- Then check the page at 1024px: nothing overflows or overlaps (a layout check, not a
  fidelity check).

## Code rules (summary; ARCHITECTURE.md is the full version)
- Layers: `app/` → `features/` → `components/` → `lib/`, `styles/`; data only in `data/`.
- Shared components are presentational: plain props, no fetching, no sample data.
- Sample repositories live in `data/sample/`, behind `DATA_SOURCE=sample` (a production
  build fails with it). Test fixtures live only in tests; the gallery stays in `app/dev/`.
  All sample values are neutral demo data: no real clinics (e.g. UMMC), no real-looking
  emails or phone numbers.
- Design tokens only (`styles/tokens.ts`); no arbitrary Tailwind values. Body text ≥ 14px,
  captions ≥ 12px. Never colour alone for status.
- "—" only for missing numbers; missing names, dates or text hide their line.
- No patient data in logs, analytics or error reports.
- Fonts are self-hosted: font files live in the repo (`next/font/local`); no network font
  fetch at build or run time.

## Every step (after "go")
- Run lint, type-check and tests; no new errors or warnings.
- Stop after each screen or batch of components and summarise: files changed, components
  used/created, anything that doesn't match Stitch.
- Commit locally after an advisor APPROVE (see Advisor loop). Conventional subject
  (feat/fix/refactor/docs/test/chore), ~50 chars, then at most 5 short bullets.
- Delete `.next` before handing a build over to me: a build or dev run inside the
  sandbox can leave a cached Turbopack failure ("binding to a port: Operation not
  permitted") that breaks my next build. `rm -rf` is denied for Claude, so ask me to
  run `! rm -rf .next`, and say so in the stop summary.
- Claude's builds: `NEXT_DIST_DIR=.next-sandbox npx next build --webpack` only (own
  folder, PostCSS in-process, no port); never write to `.next`. No e2e or `next dev`
  inside the sandbox until I say so.
- My Turbopack build (`npm run build`) and my e2e run (`npm run test:e2e`) are the
  authority before a stage closes; Claude's sandbox checks don't replace them.

## Advisor loop
- After every step (a component batch, a screen, a port), call the `build-advisor`
  subagent with what you did and the diff.
- FIX: fix it and call the advisor again. After 3 rounds on the same step, stop and ask me.
- APPROVE: commit locally (conventional message) and start NEXT.
- Stop and ask me on ASK_OWNER, a new dependency, any ask-first item, or the end of a
  build stage (a numbered step in architecture §9). Never push without me.
- Append each round to `docs/advisor-log.md`: date, step, verdict, findings, lint /
  type / test counts, and what you changed. That's what I read when I come back.
