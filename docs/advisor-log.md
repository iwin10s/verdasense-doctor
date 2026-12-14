# Advisor log

## ▶ Stage 4 summary (22 Nov 2026): CLOSED by the owner

Every screen of architecture §9 stage 4 is built on sample data behind the
`data/` interfaces, with fidelity images + a difference list per screen in
docs/fidelity/, and committed after an advisor APPROVE:

| Screen | Commit | Fidelity |
|---|---|---|
| Patients | 09a3392 (+ b150984 sample dates) | patients*.png, patients.md |
| Patient detail · Checks | 2a57ec2 | patient-checks*.png, .md |
| Patient detail · Progress | ecf7178 | patient-progress*.png, .md |
| Patient detail · Notes | 1ec6806 | patient-notes*.png, .md |
| Sidebar logo | 5b5aa3c (+ 9d6a601 source in assets/) | – |
| Auth: sign-in, error, reset, link sent | b2de400 | auth*.png, auth.md |
| Appointments | this commit | appointments*.png, .md |

- Owner decisions recorded in plan §3: 33 (check Toast), 34–37 (Notes:
  recommendation states, 1–2000 chars, unsaved-note Dialog, drafts),
  38–40 (Appointments: day split, "Status unknown", Toast wording);
  architecture §11 Notes row, §13 shifted timelines, FR_DAP_03 row.
- **Gate (owner, on 57a7b9f):** Turbopack build + check:bundle pass;
  e2e 26/26; design repo decisions 38–40 + FR_DAP_03 committed at 55c6661.
  Stage 4 closed by the owner. **Correction:** the 26 e2e tests did NOT
  include Appointments specs (`playwright test --list`: gallery, prod-404
  and smoke only). Added afterwards: tests/e2e/appointments.spec.ts, 6 tests
  × Chromium and WebKit = 12 (total 38), on the dev server with
  DATA_SOURCE=sample; not yet run by the owner (no e2e in the sandbox).
- Owner's earlier run (before Appointments): build + check:bundle pass, e2e
  26/26.
- Not in stage 4: update-password page and route protection (need real
  sessions), Playwright specs for the new screens beyond the owner's (stage 7). Stage 5 (SQL,
  test doctor account, `list-clinic-events`) is ask-first: not started.
- Captures since 22 Nov are 1280 × 691 (screen height); Patients, Checks
  and Progress images predate the logo (noted in their lists).
- Final counts: lint 0/0 · typecheck clean · 646 tests (52 files).

One entry per advisor round (CLAUDE.md "Advisor loop"): date, step, verdict,
findings, lint / type / test counts, and what changed.

## END OF STAGE 3, 21 Nov 2026: stopped at the stage gate (owner)

**Stage 3 (shared components + dev gallery) is built.** Batch 6 is reviewed
with no open code findings but is **uncommitted** (ASK_OWNER: stage gate +
Playwright). Playwright on the gallery has **not run**: this session's
sandbox hasn't applied `allowLocalBinding` (Next's PostCSS worker: "binding
to a port: Operation not permitted").

**Stage 3 commits (local; the owner pushed up to 40dfea4):**

| Hash | Message |
|---|---|
| a372701 | feat: add foundation components and dev gallery |
| f71a5a4 | feat: add TextField and AuthLayout |
| 7614e9b | feat: add app shell and patient list components |
| ea425d0 | feat: add check record and image components |
| f68fdde | feat: dev gallery at /dev and dev-only home link |
| 40dfea4 | feat: auth illustration and dot-free wound chips |
| b658f12 | feat: add StatTile and progress gallery section |
| 69ce5c9 | feat: add WoundSizeChart and register tokens in cn |
| (pending) | batch 6: Dialog, DoctorNoteCard, AiRecommendationCard, Avatar icon |

**Counts (working tree):** lint 0/0 · typecheck clean · unit tests 476/476
(36 files) · Prettier clean · e2e not run (tests/e2e/gallery.spec.ts written:
Chromium + WebKit at 1280 and 1024: every entry, no overflow, no console
errors, auth card 896px, chart a11y; 900px hides the illustration).

**Components, built vs planned (§4.1–4.3):** all 41 planned shared components
are built, each with gallery states and tests:
Button, Card, TextField, SearchField, StatusChip, InfoBanner, StateView,
SectionHeader, Tabs, ChipGroup, DataTable, Pagination, Avatar, Dialog,
SidePanel, Toast, Skeleton, StatTile, ListRow · WoundImageFrame, ImageViewer,
WoundThumbnail, MetricValue, AreaDeltaChip, AreaTrendBadge,
TissueCompositionBar, TissueLegend, WoundSizeChart, CheckListRow,
ReviewChip, DoctorNoteCard, AiRecommendationCard · AppShell, Sidebar,
TopBar, Breadcrumbs, PageHeader, AuthLayout.
Skipped: none. Batch 7 (appointments) needed only an optional Avatar `icon`
(calendar-only rows). MeetLinkCard / CalendarSyncError and the other §4.4
feature components are stage 4.

**Open questions for the owner:**
1. Playwright: restart the session so `allowLocalBinding` applies, or run
   `npx playwright test` in your terminal (it builds on :3100 and runs
   `next dev` on :3101 for the gallery).
2. OK to commit batch 6, close stage 3, and start stage 4 (screens on sample
   data)?
3. Doctor-facing copy chosen where the app speaks to the patient or Stitch
   has filler (advisor-accepted; say if you want it recorded in plan §3):
   - chart: "Dashed: approx., from the box the patient drew"; "One check so
     far. The line appears after the next check."; empty "No checks yet / The
     chart starts with the patient's first check."
   - AI card: blocked "Suggestion withheld" + "The safety check held back a
     dressing suggestion for this check."; failed "The recommendation service
     is unavailable" + "The recommendation couldn't be loaded."; none "No
     recommendation yet for the latest check." (Stitch: "record").
4. Design-doc follow-ups (not written; need your OK): architecture §4.1
   Avatar `icon`; §4.2 AiRecommendationCard states (ready / none / blocked /
   failed / loading); §2.5 tokens chart-fill, chart, aspect-frame; Tailwind
   v4 `@theme` replaces tailwind.config.ts; MetricValue "approx." (not "≈").
5. Still open from before: fsevents install script unapproved (optional);
   `npm ci` may hit the ESLint 10 peer override.

---

## RUN STOPPED, 21 Nov 2026: owner decision needed (stage 3, batch 5)

**Reason (hard stop: "a decision only I can make"):** the progress batch includes
`WoundSizeChart`, which architecture §4.2 / §1 specify as a **Recharts** line
chart. Recharts is not on tonight's pre-approved list (lucide-react,
@testing-library/user-event), and adding a dependency is an ask-first item.
The advisor returned **ASK_OWNER** on batch 5. I didn't add Recharts, didn't
hand-draw a chart (that would break the architecture's "no second chart
library" rule) and didn't start batches 6–7.

**Your choice:** (a) approve `recharts` (say a version; I'd pin the exact
current release), (b) choose another way to draw the chart (an architecture
change), or (c) put `WoundSizeChart` off until stage 4.

### Overnight run summary

**Stages done:** stage 1 (setup) and stage 2 (measurement + formatter port)
are complete and approved. Stage 3 is partly done: batches 1–4 are approved
and committed. Batch 5 (StatTile) is **staged, not committed**. It had no
code findings; the one test-date nit was fixed after the review, but it was
never re-reviewed and was held back by the ASK_OWNER.

**Commits (local only, nothing pushed):**

| Hash | Message |
|---|---|
| 24ca0fe | chore: add project safeguards |
| 4a6bc07 | chore: set up Next.js, Tailwind tokens, lint and tests |
| a86d92b | feat: port measurement rules and formatters |
| a372701 | feat: add foundation components and dev gallery |
| f71a5a4 | feat: add TextField and AuthLayout |
| 7614e9b | feat: add app shell and patient list components |
| ea425d0 | feat: add check record and image components |

**Counts (working tree, with batch 5 staged):** lint 0 errors / 0 warnings ·
typecheck clean · unit tests 334/334 in 30 files · e2e not run (sandbox, see
open questions 2–3).

**§13 fixtures (tests/scenarios.test.ts, all pass; actual = expected, cell for cell):**

| Scenario | Latest area | Delta (since) | Trend | Change since | Result |
|---|---|---|---|---|---|
| S1 | 16.8 cm² | −1.6 cm² (13 Nov) | Getting smaller | 16 Oct: ↓ 33.3% smaller | match |
| S2 | 11.2 cm² | +1.1 cm² (13 Nov) | Getting larger | 30 Oct: ↑ 24.4% larger | match |
| S3a | 14.2 cm² | −0.2 cm² (13 Nov) | No clear change | 30 Oct: ↓ 3.4% smaller | match |
| S3b | 14.9 cm² | +1.9 cm² (8 Nov) | No clear change | 21 Oct: ↑ 1.4% larger | match |
| S4 | 4.2 cm² | — | Not enough checks yet | — | match |
| S5 | 6.0 cm² | −0.4 cm² (13 Nov) | Not enough checks yet | — | match |
| S6 | 25.5 cm² | −1.5 cm² (13 Nov) | Getting smaller | 30 Oct: ↓ 15.0% smaller | match |
| S7 | approx. 11,440 px² | — | Not enough checks yet | — | match |
| S8 | approx. 13.0 cm² | — | Not enough checks yet | — | match |

**Components built vs planned (architecture §4.1–4.3 shared components):**

- Built and committed (33): Button, Card, StatusChip, Avatar, Skeleton
  (incl. chart shape), InfoBanner, StateView, SectionHeader, TextField,
  AuthLayout · AppShell, Sidebar, TopBar, PageHeader, SearchField, DataTable
  (incl. group rows), Pagination, Toast + ToastProvider, MetricValue,
  AreaTrendBadge, ReviewChip · Breadcrumbs, Tabs (underline + segmented),
  ChipGroup, ListRow, SidePanel, WoundThumbnail, AreaDeltaChip,
  TissueCompositionBar, TissueLegend, CheckListRow, WoundImageFrame,
  ImageViewer. Each has a gallery entry (app/dev/gallery) and tests.
- Staged, not committed (1): StatTile (+ StatStrip).
- Not built (4):
  - **WoundSizeChart:** blocked on Recharts (above).
  - **Dialog, DoctorNoteCard, AiRecommendationCard (batch 6):** not started
    because the run stopped. Stitch "Notes Tab" was read for their look.
  - **Batch 7 (appointments):** needs no new shared component. Segmented
    Tabs, DataTable group rows, SidePanel and ListRow are already built.
- Feature components (§4.4: PatientHeaderCard, TissueHistoryList,
  TissueMapTimeline, NoteComposer, MeetLinkCard, CalendarSyncError) belong to
  stage 4 and weren't in scope.

**Open questions for you:**
1. Recharts for WoundSizeChart: options (a), (b) or (c) above.
2. Playwright browsers can't download: cdn.playwright.dev redirects to
   storage.googleapis.com, which isn't in the sandbox network allow-list. Allow
   that host, or run `! npx playwright install chromium webkit`.
3. Local port binding is blocked, so `next build`, `next dev` and the
   Playwright web server fail. **Needed before stage 4** (screens, the 1280px
   fidelity screenshots and the 1024px checks). Options:
   `sandbox.network.allowLocalBinding: true`, a `/sandbox exclude` pattern, or
   run `! npm run build` yourself.
4. Delete the leftover probe file: `! rm ~/verdasense-doctor/.env.example`
   (the sandbox blocks me).
5. AuthLayout's brand illustration and the logo can't be fetched from Stitch
   (googleusercontent URLs). Please supply the asset files or choose a
   placeholder.
6. `npm ci` on Vercel or another machine may hit the ESLint 10 peer override
   (Next's ESLint plugins declare eslint ≤ 9).
7. fsevents' optional install script is unapproved (not needed).
8. The Flutter test harness can't rerun inside the sandbox. The §13 values
   are the ones recorded on 20 Nov.
9. Design-doc follow-ups (no `~/VerdaSense/.git` writes tonight):
   - fonts are self-hosted (`next/font/local`), no network fetch
   - "Booked" belongs in the §7 banned list
   - Tailwind v4 `@theme` in app/globals.css replaces `tailwind.config.ts`
     (§2.5)
   - §4.2 MetricValue says "≈", but the build uses "approx." as in §13 and the
     app
   - new `aspect-frame` (16/10) token
10. The end of stage 3 is a stage gate. After batches 5–6 are approved, I'll
    stop for you before stage 4 (screens on sample data).

---

## 2026-11-21 · Safeguards (before stage 1)

Not an advisor round: owner-specified setup, verified by hand.

- Added `.claude/settings.json` (permissions, Bash sandbox, PreToolUse hook),
  `.claude/hooks/guard-paths.sh` + `test-guard-paths.sh` (20 cases, all pass,
  including fail-closed and `.env.example` cases), the `build-advisor`
  subagent, and the CLAUDE.md "Scope" and "Advisor loop" sections.
- Proofs (all refused as expected): Write to `~/VerdaSense/lib/guard_probe.dart`
  (hook), Read of a `.env` file (permission rule), `git push --force --dry-run`
  (deny rule), `sudo -n true` with sandbox auto-allow on (deny rule).
  `.env.example` stays writable and readable.
- Counts: lint / typecheck / tests not set up yet (stage 1).

### Design-doc changes to make later (no `~/VerdaSense/.git` writes tonight)
- Architecture §2.5 or §1: record "fonts are self-hosted (`next/font/local`),
  no network font fetch" (owner decision, 21 Nov; already in CLAUDE.md).
- Architecture §7: the banned-text list should include "Booked" (decision
  28.1; already in the build-advisor list).

## 2026-11-21 · Stage 1 (repo setup) · round 1 · APPROVE

Counts: lint 0 errors / 0 warnings · typecheck clean · unit tests 63/63 ·
Prettier clean · e2e not run (see open question 1).

Approved dependency table (owner, 21 Nov; exact versions, lockfile committed):
next 16.4.6 · react / react-dom 19.3.1 · typescript 5.9.3 · @types/react /
@types/react-dom 19.3.0 · @types/node 24.19.2 · tailwindcss /
@tailwindcss/postcss 4.3.5 · class-variance-authority 0.7.1 · clsx 2.1.1 ·
tailwind-merge 3.7.1 · eslint 10.15.0 · eslint-config-next 16.4.6 ·
eslint-plugin-simple-import-sort 14.0.0 · prettier 3.10.1 · vitest 5.1.1 ·
@vitejs/plugin-react 6.3.0 · jsdom 31.0.1 · @testing-library/react 16.3.3 ·
@testing-library/jest-dom 8.0.0 · @playwright/test 1.65.1. Node 24 (.nvmrc,
engines >=24). npm reported "ERESOLVE overriding peer dependency": Next's
ESLint plugins declare eslint ≤ 9 peers; lint runs fine on eslint 10.

Findings:
1. OPEN QUESTION: Playwright browsers can't download. cdn.playwright.dev
   redirects to storage.googleapis.com, which isn't in the sandbox network
   allow-list. Not worked around. Options: allow that host, or run
   `! npx playwright install chromium webkit` yourself.
2. OPEN QUESTION: `next build` / `next dev` / the Playwright web server fail
   in the sandbox: Turbopack's PostCSS worker binds a local port and local
   binding is off. Not worked around (no switch to webpack). Options:
   `sandbox.network.allowLocalBinding: true`, `/sandbox exclude`, or run
   `! npm run build` yourself. Must be cleared before stage 4 (screens and
   fidelity screenshots).
3. The approved table above was only in chat until now; `npm ci` on another
   machine / Vercel may need checking because of the peer override.
4. Spacing isn't held to the token scale (`--spacing: 1px` allows `p-13`);
   `text-blue-500` renders nothing but isn't flagged. Close in stage 3,
   before components land.
5. Some patient-app colours aren't tokens yet (chartFill, compare*, …): add
   `chartFill` when the chart needs it.
6. Design-doc follow-up: architecture §2.5 says tokens feed
   `tailwind.config.ts`; with Tailwind v4 they feed the `@theme` block in
   app/globals.css, kept equal to tokens.ts by a test.
7. Leftover `.env.example` probe (untracked): the sandbox blocks deleting it;
   please run `! rm ~/verdasense-doctor/.env.example`.

Changed: stage 1 files (28), committed.

## 2026-11-21 · Stage 2 (measurement + formatter port) · round 1 · FIX

Counts: lint 0/0 · typecheck clean · unit tests 165/165 (7 files) · Prettier clean.
§13 fixtures: all nine scenarios match (no hard stop).

Findings (all about tests being less complete than claimed):
1. The first three groupWoundSites tests didn't use the Dart inputs (they
   exist in wound_sites_test.dart:29-58); test 2 was missing `leg-2` and the
   latestCheck assertion.
2. Appointment formatters (weekday, short weekday, month abbr, month year)
   were untested.
3. roundPercentsTo100's sum-to-100 loop was missing.
4. The legacy `_calculateArea` equivalence grid was wrongly skipped
   (legacyCalculateArea still exists as a test helper).

Changed: all four ported exactly. Now 166 tests (several Dart cases became
extra assertions inside existing tests).

## 2026-11-21 · Stage 2 · round 2 · APPROVE

Counts: lint 0/0 · typecheck clean · unit tests 166/166 (7 files) · Prettier clean.
§13 fixtures: all nine match. Findings: none. Committed.

## 2026-11-21 · Stage 3 batch 1 (foundations) · round 1 · FIX

Counts: lint 0/0 · typecheck clean · tests 245/245 (17 files).
Before the batch: closed stage-1 finding 4 (spacing = named tokens only;
new lint rule no-unknown-token-classes). Installed the two pre-approved
stage-3 packages (lucide-react 1.77.0, @testing-library/user-event 14.6.13);
npm 11 left fsevents' optional install script unapproved (not needed).
Stitch: "Patients" HTML unchanged since this session's first fetch (same file id).

Findings:
1. The Avatar gallery entry lacked the photo state.
2. `tracking-wider` (Tailwind default, not a token); tracking/leading
   defaults weren't reset or linted.

Changed: gallery shows a neutral placeholder photo; `--tracking-*` and
`--leading-*` reset; no-unknown-token-classes flags tracking-/leading-
(2 new RuleTester cases); `tracking-wider` removed. Now 247 tests.

## 2026-11-21 · Stage 3 batch 1 · round 2 · APPROVE

Counts: lint 0/0 · typecheck clean · tests 247/247 (17 files). Findings: none. Committed.

## 2026-11-21 · Stage 3 batch 2 (auth) · round 1 · FIX

Counts: lint 0/0 · typecheck clean · tests 261/261 (19 files).
Stitch: Clinician Sign-in (+ error state) and Password Reset unchanged since
first fetch (same file ids).
Also in this batch: fixed no-unknown-token-classes treating fractions
(`top-1/2`) as opacity modifiers; `no-unused-vars` now an error with
`ignoreRestSiblings`.

Findings:
1. I claimed the gallery test was extended; the edit hadn't applied
   (Prettier had reflowed the list). Fixed: TextField and AuthLayout listed,
   plus a test that AuthLayout shows sign-in, reset and link-sent.
2. AuthLayout rendered its own <main> + min-h-screen (nested landmarks in
   the gallery). Fixed: card only; the auth route layout will own <main>.
3. TextField spread caller props after id/aria (could break label/error
   links). Fixed: caller props first, aria-describedby merged; new test.
4. Textarea min height used the list-column width token. Fixed: new
   `textarea` (128px) token.
5. Character counter was a live region. Fixed: removed.
Now 264 tests.

## 2026-11-21 · Stage 3 batch 2 · round 2 · APPROVE

Counts: lint 0/0 · typecheck clean · tests 264/264 (19 files). Findings: none.
Note: the advisor did not fetch Stitch itself; the "unchanged" Stitch check is the builder's claim.
Carry forward: AuthLayout brand illustration (owner); the (auth) route layout must own <main>, canvas background and centring.

## 2026-11-21 · Stage 3 batch 3 (shell + patients) · round 1 · FIX

Counts: lint 0/0 · typecheck clean · tests 294/294.
Stitch: Patients unchanged (same file id); Note Saved read earlier (toast look).

Findings:
1. Toast: every visible toast's 6 s timer restarted when any toast was added
   or removed (new onDismiss each render), so they could pile up.
2. Toast: nested live regions (role=status inside aria-live).
3. MetricValue: aria-label on a plain span (not reliably read).
4. ReviewChip compact "None" used text-disabled (contrast ~2.6:1).
5. SearchField: clear lost keyboard focus and could repeat an empty search.
6. Gallery dates hard-coded with ASCII spaces.

Changed: Toast timer starts once per toast and pauses on hover/focus (tests:
two toasts 5 s apart; pause/resume); one live region (role=region
"Notifications"); MetricValue uses aria-hidden "—" + sr-only text; "None" in
text-secondary; SearchField refocuses the input and dedupes empty searches
(new test); gallery dates built with lib/format. Now 297 tests.

## 2026-11-21 · Stage 3 batch 3 · round 2 · APPROVE

Counts: lint 0/0 · typecheck clean · tests 297/297 (27 files). Findings: none. Stitch check is the builder's claim.

## 2026-11-21 · Stage 3 batch 4 (records) · round 1 · FIX

Counts: lint 0/0 · typecheck clean · tests 322/322.
Stitch: Patient Detail - Wing Teng and No Tissue Result fetched read-only today.

Findings:
1. WoundImageFrame had no error state (§4.2: loading, missing, error).
2. ImageViewer: centre-origin scale hid the top/left of the zoomed photo;
   a zoom button disabling itself dropped focus out of the modal.
3. ChipGroup and the image-view chips: radios without roving focus/arrows.
4. TissueCompositionBar: NaN/negative shares gave bad widths; all-zero drew
   an empty bar instead of the not-available line.

Changed: frame error state ("Photo couldn't load", no zoom; resets per URL)
with gallery entry and test; viewer grows the image box with Tailwind
fractions (h-3/2 w-3/2, h-2/1 w-2/1; checked with Tailwind's compiler: 150% /
200%) inside an overflow-auto box, focus moves to Reset at a limit, and
useModalFocus pulls focus back in when Tab is pressed from outside; shared
rovingIndex helper used by Tabs, ChipGroup and the view chips (tests);
tissue values cleaned once for widths and summary, zero total → not
available (tests). Now 329 tests.

## 2026-11-21 · Stage 3 batch 4 · round 2 · APPROVE

Counts: lint 0/0 · typecheck clean · tests 329/329 (29 files). Findings: none.

## 2026-11-21 · Stage 3 batch 5 (progress) · round 1 · ASK_OWNER

Counts: lint 0/0 · typecheck clean · tests 334/334 (30 files).
Stitch: Patient Detail - Progress Tab fetched read-only today.

Findings:
1. ASK_OWNER: WoundSizeChart needs Recharts (not pre-approved). See the run
   summary at the top.
2. The StatTile test caption "Change since 16 Sep" was typed with an ASCII
   space. Fixed: it's built with changeSinceLabel and the test asserts the
   U+00A0.
3. Leftover `.env.example` (known; owner to delete).

Changed: finding 2 only. Batch 5 is left staged, not committed (no APPROVE).

## 2026-11-21 · Owner request: dev gallery access · rounds 1 FIX, 2 APPROVE

Owner: /dev showed nothing in `npm run dev`. Gallery is /dev/gallery; the only
guard was NODE_ENV=production → 404 (no DATA_SOURCE or env flag).
Changed: /dev redirects to the gallery (dev), dev-only home-page link, shared
devToolsEnabled() guard, tests (dev link/redirect, production 404).
Round 1 finding: tsconfig.json had been rewritten by the owner's `next dev`
(Next 16) and wasn't in my summary. Kept the two required values (jsx
react-jsx, .next/dev/types include), restored compact formatting.
Counts: lint 0/0 · typecheck clean · tests 338/338 (31 files).
Not checked in a browser (sandbox can't bind a local port).
Committed separately from the staged batch 5.

## 2026-11-21 · Owner request: auth illustration + ChipGroup · round 1 · FIX

Round 1 (auth illustration only): the form could sit on the artwork at md
widths narrower than the full card; the log entry for the dev-gallery
round was unstaged and unmentioned; §11 row needed owner OK. Superseded by
the owner's fuller request the same morning:
- ChipGroup: no dot; selected = filled primary + semibold, aria-checked
  (plan §3 decision 30, §11 row).
- AuthLayout: owner chose "keep the built layout, tidied": WebP
  (1.3 MB PNG → 36 KB WebP via Next's bundled sharp, PNG kept), preload
  (Next 16 name for priority), illustration from lg (1024px) only, narrow
  one-column card on the tint below; four states (sign-in, error, reset,
  link sent) in the gallery and a dev preview page /dev/auth?state=…
  (plan §3 decision 31, §11 row, §4.3 wording). Design docs edited, not
  committed (no ~/VerdaSense/.git writes from the sandbox).
- Found while testing: lib/cn (tailwind-merge) dropped our type tokens next
  to colour tokens (`text-body-sm text-secondary` → `text-secondary`) since
  batch 1. Fixed by registering type, spacing and radius tokens; cn tests.
Counts: lint 0/0 · typecheck clean · tests 360/360 (33 files).
Round 2 addendum: browser check in the owner's `npm run dev` caught
/dev/auth crashing ("AUTH_STATES.find is not a function": a server page
imported a constant from a 'use client' module, which is only a client
reference on the server). Fixed with a plain module app/dev/authStates.ts.
jsdom unit tests can't catch this (no server/client module boundary); only a
real `next dev` / build does, so screens need the browser check too.
Browser: 1280 and 1024 card 896×540, form on the white side, no overflow;
900px plain card on the tint; all four states 200, no console errors.

## 2026-11-21 · Owner request: auth illustration + ChipGroup · round 2 · APPROVE

Counts: lint 0/0 · typecheck clean · tests 360/360 (33 files).
Non-blocking (dev gallery only): at a 1024px viewport the gallery's
wrappers narrow the auth card to ~870px, so its form column starts in the
artwork's fade zone. The real route and /dev/auth reach 896px. Follow-up.
Design-doc edits (plan §3 30–31, §11, §4.1, §4.3) are uncommitted in
~/VerdaSense (sandbox blocks its .git); owner to commit.

## 2026-11-21 · Stage 3 batch 5 (progress) · round 2 · APPROVE

Owner resolved round 1's ASK_OWNER: Recharts approved (3.11.0, React 19
peer range confirmed) plus react-is 19.3.1 (the Recharts README requires
react-is to match React). WoundSizeChart follows as its own step.
Test-date fix confirmed (caption via changeSinceLabel, asserts U+00A0).
Counts (whole tree): lint 0/0 · typecheck clean · tests 425/425 (33 files).
Committed: StatTile + StatStrip only.

## 2026-11-21 · Stage 3: WoundSizeChart + owner decisions · round 1 · IN REVIEW (paused)

Paused: usage limit reached while the advisor reviewed this step. Nothing
from it is committed; all changes are unstaged/untracked in the tree.
Done in the tree (lint 0/0 · typecheck clean · tests 443/443 · Prettier clean):
recharts 3.11.0 + react-is 19.3.1 (owner-approved, exact); sandbox
allowLocalBinding only; cn registers font-size/colour/spacing/radius tokens
(one test block per group); gallery padding trimmed (auth card 896px at
1024); chart-fill and chart tokens; spokenArea; WoundSizeChart (all states,
FR_HEA_01 with §13 S1/S4), gallery entry; browser-checked, no console errors.
Left: advisor verdict + commit; batch 6 (Dialog, DoctorNoteCard,
AiRecommendationCard); confirm batch 7 needs nothing new; Playwright on the
gallery; end-of-stage-3 summary.

## 2026-11-21 · Stage 3: WoundSizeChart + owner decisions · round 1 · FIX

Findings: Recharts' default accessibility layer (tab stop + role=application
inside the role=img); chart calculations inline and the app's structural
cases not ported; two self-checking tests; a misplaced doc comment in
lib/format; ReferenceLine keys could repeat; FR_HEA_01 compared code to code.

## 2026-11-21 · Stage 3: WoundSizeChart + owner decisions · round 2 · APPROVE

Changed: accessibilityLayer={false}; pure chartModel with the app's cases
(xs [0,7,28,47], unjoined runs, axis 0–30 step 10, single-point runs, change
positions, label limit, approx latest line); literal §13 S1 series; index
keys; doc comments. A jsdom a11y test proved vacuous (Recharts draws no SVG
in jsdom), so the check moved to tests/e2e/gallery.spec.ts (Chromium +
WebKit, gallery on `next dev -p 3101`; production build on 3100).
Counts: lint 0/0 · typecheck clean · tests 450/450 (34 files) · Prettier clean.
e2e written but NOT run: the session sandbox hasn't applied
allowLocalBinding (Next's PostCSS worker: "binding to a port: Operation not
permitted"). Needs a session restart, or `npx playwright test` by the owner.

## 2026-11-21 · Stage 3 batch 6 (notes) + batch 7 check · round 1 · FIX

Findings: AiRecommendationCard lacked the safety-blocked and failed states
(§7.1 FR_REC_01) and their tests/disclaimer checks (FR_REC_02); note card
showed "· Dr. X" without a date; test dates typed with plain spaces.
Changed: states blocked ("Suggestion withheld", the app's title, calm reason)
and failed (the app's unavailable title, optional Try again); disclaimer only
where a recommendation shows (tested for all five states); every state
labelled AI-generated; conditional separator (+ test); test dates via
lib/format. Gallery shows all five AI states.
Counts: lint 0/0 · typecheck clean · tests 476/476 (36 files) · Prettier clean.

## 2026-11-21 · Stage 3 batch 6 (notes) + batch 7 check · round 2 · ASK_OWNER

All round-1 findings fixed; no code findings. ASK_OWNER only for the stage
gate (end of §9 stage 3) and Playwright, which the sandbox blocks here.
Counts: lint 0/0 · typecheck clean · tests 476/476 (36 files) · Prettier clean.
Batch 6 left uncommitted pending the owner's OK.

## 2026-11-21 · Owner request: dev routes must not ship + build note · round 1 · ASK_OWNER

No code findings. Dev pages renamed page.dev.tsx; next.config.ts is a phase
function (dev server only treats `dev.tsx` as a page extension) with
distDir from NEXT_DIST_DIR (default .next). Verified with a sandboxed
`NEXT_DIST_DIR=.next-sandbox next build --webpack`: routes /, /_not-found,
/_global-error only; owner's .next untouched; tsconfig rewrite reverted.
Tests: tests/devRoutes.test.ts (phases, page.dev.tsx guard, distDir);
tests/e2e/prod-no-dev.spec.ts (404 on :3100, not run). CLAUDE.md note added.
.next-* ignored by git, ESLint, Prettier.
Counts: lint 0/0 · typecheck clean · tests 480/480 (37 files) · Prettier clean.
Owner to decide: run e2e after `rm -rf .next .next-sandbox`; architecture
§5 (line 239) and §8 (line 475) update to page.dev.tsx; the Playwright
dist-dir fix (and vitest exclude `.next-*/**`, tsconfig rewrite handling);
batch 6 commit. Nothing committed.

## 2026-11-21 · Owner request: dev routes + build/e2e setup · round 2 · ASK_OWNER

Owner approved: sandbox builds in .next-sandbox with --webpack; e2e servers
in .next-e2e / .next-e2e-dev; tsconfig types entries committed once;
explicit .gitignore lines; CLAUDE.md authority note. Owner's terminal:
Turbopack build passed, Playwright 16/16, /dev/gallery loads (page.dev.tsx).
No code findings. ASK_OWNER: the 16/16 predates prod-no-dev.spec.ts and the
new webServer folders (suite now lists 26 = 16 + 10 prod-no-dev). Owner to
run `rm -rf .next .next-e2e .next-e2e-dev && npm run build && npm run test:e2e`
and confirm 26/26 before this step is committed and stage 3 closes.
Counts: lint 0/0 · typecheck clean · tests 481/481 (37 files) · Prettier clean.
Batch 6 committed separately (owner OK; reviewed with no findings).

## 2026-11-21 · Owner request: dev routes + build/e2e setup · APPROVE (owner e2e)

Owner's terminal (fresh .next, .next-e2e, .next-e2e-dev): npm run test:e2e
26/26 (10 prod-no-dev 404 + no-link, 2 smoke, 14 gallery on the dev
server), Chromium + WebKit. Per the advisor's round 2, that is APPROVE with
no changes. Committed.

## 2026-11-21 · STAGE 3 CLOSED

Shared components (§4.1–4.3, 41) and the dev gallery are done; owner's
Turbopack build + e2e (26/26) passed. Next: stage 4, screens on sample data.

## 2026-11-21 · Stage 4: Patients screen · round 1 (code) · ASK_OWNER

Findings: (1) fidelity images and the 1024px check not done yet (owner must
run `npm run dev:sample`); (2) owner decision: live Toast "New check from
<name> · <site>" vs "New check" (§2.9 example); (3) shell labels hard-coded,
fixed: features/shell/copy.ts.
Counts: lint 0/0 · typecheck clean · tests 506/506 (40 files) · Prettier clean.

## 2026-11-21 · Stage 4: Patients screen · round 2 (fidelity) · FIX

Owner ran `npm run dev:sample`; captured all six states at 1280 (Chrome
viewport 747px tall, so pairs compare 1280 × 747) and checked 1024 in a
1024px frame. Fixed while capturing: `min-w-0` (and every `-0` spacing
class) compiled to nothing since stage 1 → `min-w-none`, lint rule flags
`-0`; table fit at 1024 (wrapping, U+00A0 number+unit); search width token
`search` 288; Sidebar brand 15px, footer no longer truncates; loading
skeleton avatar + two lines (`Column.loadingCell`); check:bundle scans
server too; `?fire=1`.
Findings: empty/no-matches smaller than Stitch; curly vs straight quotes;
Retry colour not listed; loading captured mid-pulse, page placeholders
differ; 1024 image predated the sidebar fix.
Counts: lint 0/0 · typecheck clean · tests 511/511.

## 2026-11-21 · Stage 4: Patients screen · round 3 · ASK_OWNER

All round-2 findings fixed: StateView `size="lg"` (tokens `3xl` 64,
`icon-lg` 32); straight quotes; differences 16a, 18a, 18b, 19a listed;
loading recaptured without animation; 1024 recaptured (no truncation).
Composites rebuilt without palette quantization. Gallery shows StateView
lg + text action (advisor note).
Owner decisions: Toast wording (difference 22), logo asset (difference 1).
Counts: lint 0/0 · typecheck clean · tests 516/516 (40 files) · Prettier
clean · sandbox build + check:bundle OK. Nothing committed.

Owner approved the fidelity images; Toast wording kept (plan §3 decision 33). Committed.

## 2026-11-21 · Owner requests: sample date shift + logo · round 1 FIX, round 2 APPROVE

Sample timelines shifted per patient (PATIENT_SHIFT_DAYS 0–31) so the roster
shows varied dates. Round 1: no proof on the sample data itself; §13 doc
now stale (note proposed, owner to approve); gallery logo had hex colours.
Round 2: tests/fixtures/expected13.ts (EXPECTED + cellsOf, byte-identical
expected values) and tests/sampleScenarios.test.ts: sample S1–S8 give the
§13 area, delta, trend, change since exactly, since dates moved by the
patient's shift. Logo: public/logo.svg used when present (HAS_LOGO env,
checked at dev/build start); gallery placeholder from tokens.
Counts: lint 0/0 · typecheck clean · tests 530/530 (41 files). e2e not run
(sandbox).

## 2026-11-21 · Stage 4 · Patient detail Checks tab · round 1 FIX

Built the Checks tab on sample data (all states; fidelity in
docs/fidelity/patient-checks*.png + patient-checks.md, 23 differences).
Findings: (1) a live check on another site could move the site and the
selected check (onArrive pinned only when `check` was missing); (2) live
tests didn't cover two sites, an older selected check or the open profile
panel; (3) the images query key changed on a live check, so the frame and
thumbnails went back to loading.
Changes: onArrive pins `site` and `check` independently, and row select also
writes `site`; images use `placeholderData: keepPreviousData`;
fireSampleCheck takes optional patient/site/area; new test (Aisyah, older
check selected via URL, new check on "Unnamed wound", panel open: site,
row, detail, panel unchanged); the Lim test asserts the image frame stays.
Each new assertion was checked to fail with its fix reverted.
Counts: lint 0/0 · typecheck clean · tests 552/552 (43 files).

## 2026-11-21 · Stage 4 · Patient detail Checks tab · round 2 FIX

Round 1 fixes confirmed. New finding: keepPreviousData also applied on a site
switch, so the new site's checks showed "Photo unavailable" (missing) while
their images loaded. Change: per-check loading = no images yet and the query
is pending / placeholder / fetching; CheckListRow gained `thumbnailLoading`
(passed to WoundThumbnail). Tests: site switch with a gated (slow) storage
asserts frame and thumbnails show loading, never "Photo unavailable", then
the images arrive (fails with the old isPending-only logic); CheckListRow
thumbnail loading vs missing.
Counts: lint 0/0 · typecheck clean · tests 554/554 (43 files).

## 2026-11-21 · Stage 4 · Patient detail Checks tab · round 3 APPROVE

No findings. Committed as "feat: add patient detail Checks tab".
Counts: lint 0/0 · typecheck clean · tests 554/554 (43 files) · sandbox
webpack build + check-no-sample OK. e2e and Turbopack build: owner.

## 2026-11-21 · Stage 4 · Patient detail Progress tab · round 1 FIX

Built the Progress tab on sample data (summary strip, WoundSizeChart,
TissueHistoryList, TissueMapTimeline; fidelity patient-progress*.png + .md).
Sample tissue now varies per check (areas unchanged; Checks pairs recaptured).
Findings: (1) `now={new Date()}` in render, not the §2.2 Clock; (2) three
visible differences missing from patient-progress.md; (3) hard-coded
aria-label. Changes: data/clock.ts (`Clock`, `systemClock`), `clock` on
Repositories (sample: store.now), the bundle carries `now`; test with the
system time in 2027 still shows "Change since 15 Oct" (fails with
new Date()); sample clock test; differences #27–29 added; label in copy.ts.
Counts: lint 0/0 · typecheck clean · tests 572/572 (44 files).

## 2026-11-21 · Stage 4 · Patient detail Progress tab · round 2 APPROVE

No findings. Committed as "feat: add patient detail Progress tab".
Counts: lint 0/0 · typecheck clean · tests 572/572 (44 files) · sandbox
webpack build + check-no-sample OK (round 1). e2e and Turbopack: owner.

## 2026-11-22 · Stage 4 · Patient detail Notes tab · round 1 ASK_OWNER

Built the Notes tab on sample data (AiRecommendationCard, ClinicalNoteCard
write/edit/save, previous notes; fidelity patient-notes*.png + .md, 23
differences). Findings: (1) the recommendation snapshot status → card state
mapping is a new product decision → owner; (2) useNotes imported
features/patients (cross-feature). Fixed (2): roster keys moved to
lib/queryKeys.ts; ESLint layer rules (feature → other feature, and
components/lib/data/styles → features/app) with tests/eslintLayers.test.ts.
Not committed: waiting for the owner on (1) and on fidelity rows #12, #14,
#15. Counts: lint 0/0 · typecheck clean · tests 596/596 (46 files).

## 2026-11-22 · Owner answers + unsaved-note guard (Notes tab, before round 2)

Owner approved: status mapping (plan §3 decision 34), note length 1–2000
(decision 35), #12/#14/#15 as §11 owner decision, §13 shifted-timelines
note; all written to the design docs (uncommitted in ~/VerdaSense). Owner
fix: never drop unsaved note text silently → UnsavedNoteProvider (Dialog
"Discard unsaved note?" Keep editing / Discard) on tab, site, another
note's Edit, live View, leaving links, Sign out (lib/leaveGuard), plus
beforeunload (decision 36); tests for each path. Logo: owner's
public/logo/healingVision_icon.png → public/logo/logo.webp (64px).
Counts: lint 0/0 · typecheck clean · tests 606/606 (47 files).

## 2026-11-22 · Stage 4 · Patient detail Notes tab · round 2 FIX

Findings: (1) public/logo/healingVision_icon.png would be served at a URL
with the banned name (and is unused, 620 KB) → owner to move the source out
of public/; only public/logo/logo.webp gets committed (made with Next's
bundled sharp, no new dependency). (2) The discard dialog (#24) has no
fidelity image yet → needs `npm run dev:sample` on 3000 (down). Blocked on
the owner for both; round 3 (last) after that.

## 2026-11-22 · Stage 4 · Patient detail Notes tab · round 3 APPROVE

No findings. Logo source moved to assets/brand (not served, not committed);
drafts per check (decision 37) with tests; Notes set recaptured at 1280×691
(screen height change) incl. the discard dialog, restored draft and 1024px
dialog. Committed separately: the logo, then the Notes tab.
Counts: lint 0/0 · typecheck clean · tests 616/616 (49 files).

## 2026-11-22 · Stage 4 · Auth screens (sign-in, error, reset, link sent) · round 1 APPROVE

Session signIn / requestPasswordReset (sample: the doctors' emails +
SAMPLE_PASSWORD; InvalidCredentials for wrong password, unknown or patient
email; reset resolves for any address). features/auth, app/(auth) routes;
Sign out → /sign-in. Fidelity auth-*.png + auth.md (8 differences; reset
copy verbatim from the Stitch HTML). No findings.
Counts: lint 0/0 · typecheck clean · tests 626/626 (50 files) · sandbox
webpack build + check-no-sample OK.

## 2026-11-22 · Stage 4 · Appointments · round 1 ASK_OWNER (stage gate)

Built on sample data (A1–A6, merge per plan §6, sync error only on failure,
live changes, detail panel with Meet link). Not committed. Owner decisions
needed: (1) Upcoming/Past split by Malaysia day (built) vs by exact start
time (FR_DAP_03 "split by injected now"); (2) stored statuses other than
confirmed/completed/cancelled: show Confirmed (built) or treat as
unexpected. Stage 4 gate: owner's Turbopack build + check:bundle and e2e.
Counts: lint 0/0 · typecheck clean · tests 644/644 (52 files) · sandbox
webpack build + check-no-sample OK.

## 2026-11-22 · Stage 4 · Appointments · round 2 (code approved; ASK_OWNER = stage gate only)

Owner decisions applied: day split (plan §3 decision 38, FR_DAP_03 row
updated), "Status unknown" for any value other than confirmed/cancelled
(decision 39; read-only check: the app writes only confirmed and
cancelled, nothing writes completed), Toasts New / Cancelled / Updated
(decision 40). assets/ committed (9d6a601). Past and live-update images
retaken. No findings on the code; the stage close waits for the owner's
Turbopack build, check:bundle and e2e on this commit.
Counts: lint 0/0 · typecheck clean · tests 646/646 (52 files) · sandbox
webpack build + check-no-sample OK.

## 2026-11-22 · Stage 5 step 1 · SQL schema + RLS migration files (written, not applied)

Owner go for stage 5 step 1 only. supabase/migrations/ 0001 doctors +
is_doctor(), 0002 doctor SELECT policies (additive), 0003 doctor_notes,
0004 realtime (adds missing tables only), 0005 appointments status check
(NOT VALID, optional); supabase/preflight/stage5_preflight.sql (read
only); tests/migrations.test.ts (static guards). Nothing applied, no .env,
no edge function, no account, no Supabase swap. Stopped for the owner:
note-edit rule conflicts with decision 3 / FR_REC_05; status values stay
lowercase. Advisor not run yet (owner asked to stop and review first).
Counts: lint 0/0 · typecheck clean · tests 665/665 (53 files).

## 2026-11-22 · Stage 5 step 1 · Applied to Supabase by the owner (~10:50)

The owner applied the stage 5 SQL from the advisor's copy:
- 0001 doctors + is_doctor(): as written.
- 0002 doctor read policies: as written; storage policy applied via: not
  stated by the owner (the note read "FILL:<SQL editor / Dashboard>").
- 0003 doctor_notes with one change: the UPDATE policy is "doctor_notes:
  doctors edit", using/with check (public.is_doctor()), per plan decision 3
  / FR_REC_05 (any active doctor edits any note's body). The owner's earlier
  "own notes only" rule is withdrawn. Column grant, stamp trigger, no
  deletes unchanged.
- 0004 realtime: as written.
- 0005 appointments status check: NOT applied; removed from the repo.
- Preflight run before applying: not stated (the note read "FILL:<run
  before applying / not run>").
- Verification output: not included in the owner's message; to be added.

Repo now matches the database (verified, see the next entry): 0003 cites
decision 3 with the edit policy;
0005 deleted; tests/migrations.test.ts checks the UPDATE policy doesn't
require doctor_id = auth.uid() (fails with the old policy) and that no
appointments migration exists.

### Backlog

- Add an appointments status check after preflight P4 shows only
  confirmed/cancelled and all writers are verified.

## 2026-11-22 · Stage 5 step 1 repo sync + Appointments e2e · ASK_OWNER

Advisor: no defects in the SQL or tests (read-only pass of 0001–0004 against
plan §4: SELECT-only doctor policies, insert as self on that patient's
check, any doctor edits body only, no deletes). Open for the owner before
commit/push: (1) verification output + preflight ran? + storage policy via
SQL editor or Dashboard; (2) `npm run test:e2e` with the new specs (38
expected; the 3101 dev server now has DATA_SOURCE=sample); (3) confirm
commit + push after seeing this. 0003 header now says "per the owner's
report; verification output pending". Nothing committed.
Counts: lint 0/0 · typecheck clean · tests 664/664 (53 files).

## 2026-11-22 · Stage 5 step 1 · Owner's verification output, commits

Owner's output (pasted in chat):
- pg_policies, the 12 policies added by 0001–0003: appointments, users,
  wounds, time_assessments, recommendation_snapshots, retrieval_snapshots
  "doctors read" (SELECT); storage.objects "app files: doctors read"
  (SELECT); doctors "doctors: read" (SELECT); doctor_notes "patient reads
  own" (SELECT), "doctors read" (SELECT), "doctors insert own" (INSERT),
  "doctors edit" (UPDATE). Matches 0001–0003 as committed.
- doctor_notes column grants to authenticated: SELECT and INSERT on all 8
  columns; UPDATE on body only. No anon rows. Matches 0003.
- Not stated (placeholders left in the owner's note): whether the
  preflight ran; storage policy via SQL editor or Dashboard; the third
  query result; the e2e count with the new Appointments specs (38 listed).

Finding from the grants (no change made; SQL is ask-first): the table-level
INSERT grant (as in plan §4.4) lets a doctor set `updated_by`,
`updated_at`, `created_at` and `id` on insert, so a new note could claim
"Edited by Dr. <someone else>" before any edit. Proposed fix for the
owner: `revoke insert on public.doctor_notes from authenticated; grant
insert (wound_id, patient_id, doctor_id, body) on public.doctor_notes to
authenticated;` (defaults fill the rest).

Test-doctor plan: step 4 (deleting the doctor's public.users row) dropped
by the owner. Doctors are excluded from the roster by query (plan §4.2
option A).

Migration checks 19 → 18: the three per-file checks for the deleted 0005
file (never mentions wound_area_cm2; no grant to anon / no anon or public
policy; never drops or alters a policy) went with the file; two were added
(doctor_notes UPDATE is "doctors edit" without doctor_id = auth.uid();
no appointments status migration). Suite 665 → 664.

Production-404 and smoke specs run only in the chromium / webkit projects
against the production build on 3100 (12 of the 38); the gallery and
Appointments specs run on the 3101 dev server with DATA_SOURCE=sample.

### Backlog

- Stage 6: the Supabase patients query must exclude doctors
  (`users where user_id not in (select user_id from doctors)`, plan §4.2
  option A); the sample repository already does.
- doctor_notes INSERT column grant (above), owner's decision.

## 2026-11-22 · e2e with the Appointments specs (owner)

After `rm -rf .next`, the owner ran `npm run test:e2e` on 2d51797.
**Correction (owner, later message): 36/38 passed, 2 failed.** The first
note "done and passed" was wrong. The failing tests are not named yet; they
need the owner's output to fix (no e2e in the sandbox). Production-404/smoke on the production build, gallery and
Appointments on the sample dev server.

## 2026-11-22 · Batch step 0 · Housekeeping (owner away; batch rules)

- ae40f78 pushed.
- Corrections from the owner: e2e **36/38** (2 failures, names not given;
  the batch template still read "FILL:<passed>/38", the earlier message
  said 36); preflight **not run** before applying; storage policy applied
  via the **SQL editor**; third query result = the doctor_notes column
  grants (authenticated: SELECT + INSERT on all 8 columns, UPDATE on body),
  as already logged.
- Test-doctor plan: no delete from public.users (plan §4.2 option A,
  doctors excluded by query). Confirmed: the plan shown on 22 Nov has no
  such step.
- Production-404 + smoke specs: run only in the chromium / webkit projects
  against the production build on 3100 (`playwright test --list`: 12 of
  38); gallery + Appointments specs on the 3101 sample dev server. No fix
  needed.
- Migration checks 19 → 18: three removed (not two), the per-file checks
  for the deleted 0005 file: "never mentions wound_area_cm2", "no grant to
  anon, no policy for anon or public", "never drops or alters an existing
  policy"; two added: "doctor_notes UPDATE: any active doctor (decision
  3)", "appointments is not constrained in stage 5".

## 2026-11-22 · Batch step 1 · Narrow doctor_notes INSERT grant · APPROVE

supabase/migrations/20261122120005_doctor_notes_insert_columns.sql:
revoke insert on doctor_notes from authenticated, then grant insert
(wound_id, patient_id, doctor_id, body). Written, NOT applied (owner
applies). Migration test pins order and the exact columns. Carry into
step 3: the Supabase notes repository inserts only those four columns and
updates only body by id (no multi-column upsert), with mocked tests.
Counts: lint 0/0 · typecheck clean · tests 668/668 (53 files).

## 2026-11-22 · Batch step 2 · list-clinic-events (written, NOT deployed) · FIX → APPROVE

supabase/functions/list-clinic-events/{handler.ts,index.ts}, plan §6 B:
JWT → user (401), is_doctor() (403; a failed check 502), 1–90 Malaysia
days, Google events.list read-only (singleEvents, orderBy startTime,
Asia/Kuala_Lumpur, paged), appointments looked up by google_event_id as
the caller under RLS (no service role key), output `{ events: [...] }`
with appointmentId + stored appointmentStatus. No DB writes, nothing
logged. tests/listClinicEvents.test.ts: 20 tests, Supabase and Google mocked.
- Round 1 FIX: plan §6 B output line didn't match. Updated in
  ~/VerdaSense/design/doctor_dashboard_plan.md (uncommitted, for the
  owner), citing the owner's batch instruction. Also: isDoctor failure →
  502, comments on the paging cap and the `in` filter, `deno check` note.
- Round 2 APPROVE.
Secrets (names only): GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
GOOGLE_REFRESH_TOKEN, CLINIC_CALENDAR_ID (already set for book-slot);
SUPABASE_URL, SUPABASE_ANON_KEY (built in). Settings: Verify JWT on;
0001–0002 applied (done); `deno check` before `supabase functions deploy
list-clinic-events`. Deploy is the owner's.
Counts: lint 0/0 · typecheck clean · tests 688/688 (54 files).

## 2026-11-22 · Batch step 3 · Supabase data source (DATA_SOURCE=supabase) · FIX → APPROVE

- Deps (architecture §1): @supabase/supabase-js 2.119.0, @supabase/ssr
  0.12.7, pinned.
- DATA_SOURCE: sample, or unset on the dev server → sample; `supabase` only
  when named; unset in a production build → none (not connected). Sample in
  a production build still fails. Architecture §2.2 updated (uncommitted in
  ~/VerdaSense/design), citing the owner's batch.
- data/supabase/: browser client (publishable key only), error mapping (raw
  messages dropped), repositories (explicit columns, no area column; roster
  excludes doctors by query; notes insert 4 columns / update body by id, no
  upsert; signed URLs 1 h; non-doctor sign-in → signed out,
  "Incorrect email or password"; calendar via list-clinic-events), realtime
  (wounds, appointments, doctor_notes).
- proxy.ts + data/server/proxySession.ts: only with DATA_SOURCE=supabase;
  dashboard needs a session and is_doctor().
- LiveEvent 'note-changed'; useLiveNotes (another doctor's note → refetch
  in place + Toast; own edits skipped); roster refetches silently.
- .env.example: placeholders only.
- Round 1 FIX: dev default must stay sample; architecture §2.2 out of date.
  Round 2 APPROVE.
- Mocked tests: repositories 15, live 4, proxy 7, live-notes screen 2,
  DATA_SOURCE 2.

Open for the owner:
- PROPOSED Toast wording "Note updated: <patient name>" (not a §3
  decision yet).
- No /update-password page: with Supabase the reset link 404s until it is
  built from a Stitch screen.
- data/database.types.ts not generated (needs a project connection).
- Not-a-doctor redirect to /sign-in shows no message.
- One realtime channel per live hook (fine now; could share one later).
- e2e not run (sandbox).
Counts: lint 0/0 · typecheck clean · tests 717/717 (57 files); sandbox
production build OK, check:bundle OK.

.env.example could not be committed from the sandbox (git cannot read .env* files there); the owner adds it: `git add .env.example`.

## 2026-11-23 · Owner: 0005 applied, function deployed, DATA_SOURCE=supabase

- 0005 applied by the owner; their column-privilege output for
  doctor_notes / authenticated: INSERT on body, doctor_id, patient_id,
  wound_id only; SELECT on all 8 columns; UPDATE on body. Matches 0005.
- list-clinic-events deployed by the owner; `.env.local` filled with
  DATA_SOURCE=supabase (values not seen by Claude).
- e2e: the owner reports 36 tests, not 38 (the "36/38" was a count, not
  two failures). Sandbox `playwright test --list` shows 38; the difference
  is not explained yet.
- e2e (owner, 23 Nov, .env.local with DATA_SOURCE=supabase): **38 passed**
  (26.0s), including all 12 Appointments specs on Chromium and WebKit. The
  earlier "36" is resolved; no failures.

## 2026-11-23 · Fix: show real sign-in and reset errors · APPROVE

Owner on DATA_SOURCE=supabase: doctor sign-in said "Incorrect email or
password"; Forgot password sent no email. Cause in step 3 code: every
non-network sign-in error became InvalidCredentials, and reset errors were
swallowed. Now InvalidCredentials only for Supabase's invalid_credentials;
other errors show the existing "Couldn't sign in" / "Couldn't send the
link" banners. FR_DAU_03/04 unchanged (non-doctors still "incorrect";
Supabase answers alike for unknown emails). supabase/.temp/ (CLI state)
added to .gitignore. Open for the owner: check the doctors row; built-in
email limits (own SMTP is an Auth-settings change, ask-first); /update-
password page; deno.lock and AGENTS.md (untracked, tool-generated).
Counts: lint 0/0 · typecheck clean · tests 718/718 (57 files).

## 2026-11-23 · /update-password, decision 41, Sign out below the name · FIX → APPROVE

Owner (chat): build the update-password page; cancelled appointments out
of Upcoming (chose "Hide from Upcoming"); Sign out below the name; no
profile page.
- /update-password (decision 43): code exchanged once, removed from the
  URL; form (≥ 8 characters, confirm must match) → "Password updated";
  expired/used link → "This link has expired" + "Send a new link". Session
  repository: beginPasswordUpdate, updatePassword (Supabase + sample).
  Wording proposed.
- Decision 41: cancelled never in Upcoming; in Past once its day passed;
  a live cancel keeps an open panel open.
- Decision 42: no profile page. Sidebar: Sign out below the name (§11
  owner decision).
- Fidelity: docs/fidelity/auth-update-password{,-expired,-done,-1024}.png,
  sidebar-sign-out.png; differences in auth.md #9–14, sidebar.md #1–3.
- Round 1 FIX: architecture §7.1 FR_DAP_03 row didn't mention decision 41.
  Round 2 APPROVE. Design-doc edits uncommitted for the owner.
Owner to do: add `<site>/update-password` to Auth → Redirect URLs; open
reset links in the same browser that requested them (PKCE).
Counts: lint 0/0 · typecheck clean · tests 726/726 (58 files).

## 2026-12-06 · Stage 7 · Sample-data e2e specs · FIX → APPROVE

Owner (chat): e2e specs on DATA_SOURCE=sample for Patients (FR_PAT_01–04),
Checks (FR_WMO_01, 03, 04, 05), Progress (FR_HEA_02, 04, 05), Notes
(FR_REC_01, 03, 05), the banned-text scan (with "Booked") and NFR-03; check
FR_DAP_04; no Supabase, patient-app or config changes.
- New: tests/e2e/{sampleServer.ts, patients, checks, progress, notes,
  banned-text, error-states}.spec.ts. Each spec sets `test.use({ baseURL:
  'http://localhost:3101' })` (the sample dev server the config already
  starts), so the chromium / webkit projects run it there. No config change;
  the config comment "chromium/webkit = production build" now holds only
  for the older specs (widening DEV_SERVER is cleaner; needs the owner's OK).
- FR_DAP_04: already covered by appointments.spec.ts (new booking). The
  cancel / update Toasts (decision 40) have no e2e test: `fire=appointment`
  only adds a booking.
- Banned-text: 31 page states + every patient × tab × wound site,
  case-sensitive, text-transform removed before reading innerText.
- Round 1 FIX: "9 patients" also matched the pagination line (exact match
  now); timeline areas read from the whole item ran the year into the
  area (area span only now); test names must start with the requirement
  ID (§7), now done. Round 2 APPROVE.
- e2e NOT run: in the sandbox the web server failed (EPERM on .env;
  Turbopack "unable to start FSEvent stream"). Not committed until the
  owner's run shows them passing.
Owner to do: `! rm -rf .next .next-e2e .next-e2e-dev .next-sandbox`, then
`npm run test:e2e` (expect 162 = 38 existing + 62 new per browser).
Counts: lint 0/0 · typecheck clean · unit 726/726 (58 files) · prettier
clean · `playwright test --list` 162 (was 38).

## 2026-12-07 · Stage 7 · FR_PAT_02 fix, "Edited by" on the note card, FR_HEA_03 · ASK_OWNER

- Owner e2e run: 160/162 passed; FR_PAT_02 failed on both browsers (two "Clear search" buttons, strict mode).
- Changes: FR_PAT_02 scopes the no-match button to its status region and also clicks the field's ✕;
  ClinicalNoteCard shows "Edited by Dr. <editor>, <date>" (plan §4.4 line 413, owner-approved; name
  hidden when missing); notes.spec :117/:139 assert the editor; new FR_HEA_03 test in progress.spec
  (S1/S2/S6 "Change since <baseline>: arrow + word"; S4/S5/S7/S8 "Change since first check: —");
  playwright.config.ts comment only.
- Checks: lint 0/0, tsc clean, unit 726/726 (58 files), prettier clean, `playwright test --list` 164.
  E2E not runnable in the sandbox (.env EPERM, Turbopack FSEvent); owner runs it.
- Verdict ASK_OWNER: (1) uncommitted edits in ~/VerdaSense/supabase/functions/{book-slot,get-slots}
  and new deno.lock files there; (2) edits to ~/VerdaSense/design/{backlog,release-checklist,todo-2026-11-17}.md.
  Neither was made by Claude in this step; owner to confirm they're theirs. (3) Notes tab at 1024px with
  the longer "Edited by" line not yet checked; copy change vs Stitch's "Last edited" has reason plan §4.4.
- Not committed yet: waiting for the owner's e2e run.
- Owner (7 Dec): the ~/VerdaSense edge-function logging, deno.lock files and design-doc edits are the
  owner's own (separate repo and session); left alone and not part of these commits. Findings 1–2 closed.

## 2026-12-07 · Stage 7 · Clear search from the no-match message · APPROVE

- Owner e2e run: 162/164; FR_PAT_02 failed. Chromium: app bug, the no-match "Clear search" left the old
  text in the box (the remount read `?q=` before router.replace landed). WebKit: the test typed before
  hydration (openRoster waited only for the server-rendered heading).
- Fix (owner-approved): PatientsScreen rebuilds the search field empty on that click (`field` state
  {key, value}); Back/Forward still mounts the box from `?q=`. ✕ path untouched.
- Tests: the no-match unit test asserts the box is "" (fails without the fix); new test: mounting with
  q=priya shows it in the box and filters. e2e openRoster waits for the "N patients" count.
- Checks: lint 0/0, tsc clean, unit 727/727 (58 files), prettier clean. Advisor: 2 of 5 of its vitest
  runs hit 5 s timeouts in unrelated files (AppointmentsScreen, PatientDetailScreen, devRoutes): flaky
  under load, to look at before stage 7 closes.
- Not committed: waiting for the owner's e2e run. Notes tab at 1024px with "Edited by" still to check.

## 2026-12-07 · Stage 7 · Note card footer at 1024px · round 1 FIX

- Owner report: at 1024px (real data) the ClinicalNoteCard footer overflowed ("Saved …" past the
  card edge; visibility + signed-by squeezed to 3 lines).
- Fix: footer row `flex flex-wrap items-baseline justify-between gap-x-md gap-y-xs wrap-anywhere`,
  both spans `min-w-none`, no `whitespace-nowrap`; date stays text-label-sm (12px); DOM order kept.
- New e2e (notes.spec, 1024×800): saved/edited line inside the card, no sideways scroll.
- Advisor FIX: (1) sample names "Aria"/"Ben" are too short, so the test likely passes on the old
  footer; (2) the visibility + signed-by span and the reading order weren't asserted.
- Changed: the test swaps in a long name with `">` for signer and editor (textContent only), checks
  both spans' left/right/bottom edges against the card, DOM order and on-screen order (right of or
  below), card and page scrollWidth.
- Checks: lint 0/0, tsc clean, unit 727/727, prettier clean, `--list` 166.
- Round 2: APPROVE, no findings (lint 0/0, tsc clean, unit 727/727, prettier clean, `--list` 166).
  Not committed: waiting for the owner's e2e run (expect 166).

## 2026-12-07 · Stage 7 · FR_REC_05 WebKit race · APPROVE

- Owner full run (before the footer fix): 163/164; patients spec green on both browsers (Clear search
  fix and hydration wait confirmed). FR_REC_05 failed on WebKit only.
- Cause (error-context snapshot): no reload (Toast and the edited note still shown); the page stayed on
  the 15 Nov check. setParams builds the URL from the last-rendered params, so the Notes click replaced
  the URL before the check click landed and restored check=S1-2. A test race.
- Fix (test only): click the 16.8 row, wait for aria-current and ?check=S1-5, then Notes (aria-selected)
  and N1 on the card before asserting the list. No timeout raised, no assertion loosened.
- Open for the owner: (a) app: two clicks within one router update can lose the first (setParams reads
  stale params); (b) vitest 5 s timeout flake under load (advisor saw 726/727 once, "note drafts survive
  Back/Forward > saving clears the draft").
- Checks: lint 0/0, tsc clean, unit 727/727, prettier clean, `--list` 166 (notes.spec webkit: 6).
- Owner (7 Dec): notes.spec on WebKit 18/18 (--repeat-each=3); full suite 166/166. Notes tab checked
  by eye at 1024 and 1280 (screenshot not saved). Committed locally in six commits; not pushed.

## 2026-12-07 · Stage 7 · Unit-test timing: sample latency and fixed sleeps · APPROVE

- Cause of the 5 s timeouts under load: the sample repos' real 350 ms delay per call (4–5 calls per
  screen test), a 400 ms fixed sleep (AppointmentsScreen), and a cold `@playwright/test` import inside
  a devRoutes test. Rendering was not the cost.
- Changes: `createSampleStore(now, { latencyMs })`, default SAMPLE_LATENCY_MS = 350 (dev server and e2e
  via sharedStore, unchanged; `?sample=loading` unchanged); unit tests pass 0. The empty-state test waits
  for `client.isFetching() === 0`; devRoutes imports playwright.config statically. Fake timers for drafts
  skipped (draft test 483 ms, not tight). No worker cap, no global timeout change.
- Timings (max ms, before 3 runs → after 3 runs / 1 run alongside the sandbox build): suite 27 s → 6.5 s
  (9.4 s loaded); saving clears the draft 1528 → 483/483; live cancel 1456 → 80/117; live update
  1442 → 80/87; FR_REC_03 1209 → 242/226; FR_REC_05 1179 → 177/165; empty/error 1131 → 35/30;
  devRoutes webServers 410 → 0/0. Slowest now: eslintLayers (real ESLint), 1151 / 1812 loaded.
- Checks: lint 0/0, tsc clean, unit 727/727 on all 4 runs, prettier clean.

## 2026-12-07 · Stage 7 · Access-check harness (plan §8.1) · round 1 ASK_OWNER (8 findings)

- Files (nothing run against Supabase): tests/access/supabase/config.toml (separate never-linked
  workdir; the repo's supabase/ is linked to the hosted project), scripts/access/prepare.mjs (scan
  the live dumps, write local migrations, copy list-clinic-events unchanged), drift-report.mjs
  (live vs 0001–0005 → docs/access-drift.md), checks.mjs (12 rows + 2 extras → docs/access-checks.md),
  .gitignore entries for the generated/raw files.
- Findings: (1) uncommitted ~/VerdaSense patient-app/repository/design-doc changes; owner to confirm.
  (2) A and B appointments in the same confirmed slot → unique-index clash. (3) Rows 2/6/8 accepted
  any error; row 2 failed on the FK alone. (4) Scan missed webhook/pg_net calls and several secret
  patterns. (5) ALTER TABLE storage.objects would fail the reset. (6) Dangling else: column REVOKEs
  ignored in the drift report. (7) Grants only on two tables. (8) No note on the missing sign-up trigger.
- Changes: separate slots; row 2 uses Doctor 1's id; rows 2/6/8 require 42501; scan exits 1 before
  writing on data, secrets, URLs, outbound calls and real emails (dry-run: webhook + top-level INSERT
  flagged, plpgsql body not); storage policies only; braced grant/revoke; info grants on users,
  wounds, appointments, storage.objects; "Differences from production" section.

## 2026-12-07 · Stage 7 · Access-check harness · round 2 ASK_OWNER

- Finding 2: row 11's anon note insert used woundA2 (already has the 6c note), so a 23505 could
  pass it. Fixed: fresh note-free wound; requires 42501; the code is shown.
- Finding 1 (~/VerdaSense changes, 16:55–17:02) still open for the owner.
- Checks: lint 0/0, tsc clean, unit 727/727, prettier clean, node --check on all three scripts.
  Nothing committed; nothing run against any Supabase.

## 2026-12-07 · Stage 7 · Access-check harness · round 3 ASK_OWNER

- No code findings: row 11 fix confirmed; rows 2/6/8/11 require 42501; lint 0/0, tsc clean,
  unit 727/727, prettier clean, node --check on all three scripts.
- Open for the owner: uncommitted ~/VerdaSense patient-app, wound_repository and design-doc changes
  (7 Dec 16:55–17:02). Not made by Claude in this session. Harness not committed until confirmed.
- Owner (7 Dec): the ~/VerdaSense changes from 16:55 onward are the owner's (Stage 8, doctor notes in
  the patient app, separate session). ~/VerdaSense is out of scope for this session from now on.
  Harness committed locally; not pushed. Not yet run (waiting for Docker).

## 2026-12-07 · Stage 7 · Realtime publication mirrored for the local stack · FIX

- Change: prepare.mjs writes 00000000000002_live_publication.sql (wounds, appointments,
  doctor_notes, from the owner's hosted pg_publication_tables query, 7 Dec) only when the dump has
  no publication statements; the generated access-checks report says it was mirrored, not dumped.
- Finding: `npm run typecheck` fails (5 errors) on the generated Deno copy
  tests/access/supabase/functions/list-clinic-events/index.ts, which tsconfig doesn't exclude.
  Proposed fix (tsconfig exclude) is a config change: waiting for the owner's OK.
- Checks: lint 0/0, unit 727/727, prettier clean, node --check OK; typecheck FAIL (above).
- Owner (7 Dec): tsconfig exclude approved ("tsconfig exclude: yes"); also approved the drift-report
  IN → = ANY(ARRAY[…]) rewrite and comparing the hosted publication list with 0004.

## 2026-12-07 · Stage 7 · Access-check follow-ups · round 1 FIX → round 2 FIX → commit

- Changes: tsconfig excludes tests/access/supabase/functions (typecheck clean again);
  scripts/access/livePublication.mjs holds the hosted list (wounds, appointments, doctor_notes);
  prepare.mjs writes the publication migration only when the dump has none; checks.mjs appointment
  setup adds the live NOT NULL patient_name / phone; drift-report.mjs normalises
  `= ANY (ARRAY[…])` as `IN (…)` and compares the publication with 0004.
- base_schema.sql read in full (852 lines): schema, policies and grants only; no data, keys, emails,
  URLs or webhook / pg_net triggers. prepare.mjs scan on the real dumps: OK.
- Drift on the real dumps: "Differences to review: 0" (publication compared: all three live and in 0004).
- Round 1 findings: report pointed at prepare.mjs for the list; prepare header said the dump files
  are "committed"; stray comment; access-drift.md tracking unstated. Fixed (header now
  "commit: owner's call"). Round 2: log entries and the tsconfig OK missing from the log: added here.
- Checks: lint 0/0, tsc clean, unit 727/727, prettier clean, node --check on all four scripts.
- Not committed, owner's call: tests/access/base_schema.sql, tests/access/storage_policies.sql,
  docs/access-drift.md (checks need the two .sql files, from git or regenerated from the dumps).

## 2026-12-07 · Stage 7 · Access row 8: fixture grants · round 1 FIX

- Owner: hosted doctor_notes UPDATE for authenticated = false/false/false/true (table-wide,
  doctor_id, patient_id, body); row 8 FAIL is a local-fixture artifact. Asked: confirm locally,
  fix the fixture, make drift-report compare effective privileges, add a preflight.
- Confirmed locally: t/t/t/t; every `public` table had anon/authenticated ALL from the local
  stack's default privileges (pg_dump never revokes them).
- Changes: fixtureGrants.mjs (reset defaults, re-apply the dump's 43 GRANT/REVOKE) → prepare.mjs
  writes 00000000000001_live_grants.sql (storage 02, publication 03); drift-report simulates
  Supabase defaults and compares fixture vs production for all tables (0 differences, 53 grants;
  mutation without the reset: 116, incl. doctor_notes · update · *); checks.mjs preflight via
  psql refuses unless local = production; "Fixture findings" in the report.
- Verified in BEGIN … ROLLBACK on the local DB: doctor_notes f/f/f/t, table ACLs match the dump.
- Findings: (1) the function reset also revoked PUBLIC EXECUTE, which production keeps on
  doctor_notes_stamp_edit; (2) unused ROLES / createdTables exports.
- Fixed: PUBLIC left at Postgres's default (proacl now matches the dump for all 5 functions);
  createdTables removed, ROLES used by drift-report and RESET_SQL.
- Checks: lint 0/0, typecheck clean, unit 727/727, prettier clean, node --check 5/5, drift 0.
- psql is now required to run checks.mjs (system tool, not an npm dependency).
- Round 2: APPROVE, no findings (lint 0/0, typecheck clean, unit 727/727). Committed locally.
  Owner to re-run: prepare.mjs → db reset → functions serve → checks.mjs (preflight must print
  false/false/false/true; row 8 must pass).

## 2026-12-07 · Stage 7 · Access row 12: Realtime · round 1

- Owner's re-run: 11/12; row 8 passes (preflight false/false/false/true); row 12 "0 own, 0 other".
- Diagnosis (evidence from the local DB; `supabase status` is blocked by the sandbox's Docker socket):
  1. Publication after reset: appointments, doctor_notes, wounds in supabase_realtime. OK.
  2. Realtime: tenant connections and replication slots active (wal2json + pgoutput). OK.
  3. Timing: the cause. DB up 10:04:08; Realtime's per-tenant change reader (realtime_rls,
     replication connection) started 10:06:10.4748 / .4782, set off by row 12's subscribe; row 12's
     inserts at 10:06:10.4736 (B) and .4785 (A), before the reader was ready. SUBSCRIBED is only
     the channel join; Realtime's "Subscribed to PostgreSQL" system message is the ready signal.
  4. Auth: setAuth(A's token) before subscribe; a repro signed in through Auth (ES256 token,
     same channel, service-role REST inserts) on the warm stack got own=1 other=0. OK.
  5. Filter: schema public, table wounds, INSERT, no filter. OK.
- Fix: row 12 waits for the postgres_changes system message (status ok, 15 s) before inserting;
  waits up to 10 s for A's event, then 1 s for a stray B event. Pass condition unchanged (A's own
  insert seen AND nothing of B's), now also requiring readiness: stricter. New failure text "postgres_changes <reason>" if not ready.
- Checks: lint 0/0, typecheck clean, unit 727/727, node --check OK. Verdict: APPROVE. Diagnostic rows (image_url 'diag…') were
  inserted into the local DB; the owner's db reset clears them.

## 2026-12-07 · Stage 7 · Access checks wrap-up · APPROVE

- Owner: 12/12 (plus 6c, 10b); repo is private; commit the fixture and the results, no push.
- Fix: drift-report's info-grants call still passed INFO_TABLES positionally after f02c038's
  options signature, so the section listed doctors / doctor_notes; now `{ tables: INFO_TABLES }`
  (section lists appointments, objects, users, wounds; total unaffected, 0).
- Content check before committing: base_schema.sql (852 lines, read in full) and
  storage_policies.sql (4 storage.objects policies): schema only; no data rows, secrets, URLs or
  emails (the one `insert` is handle_new_user's body). access-checks.md / access-drift.md: no hits.
- History scan (owner asked, report only): no .env or key files ever committed; no key, token or
  password values; no hosted project URL. Emails: author metadata; docs/fidelity/auth.md:30 quotes
  the Stitch mockup's replaced address.
- Checks: lint 0/0, typecheck clean, unit 727/727.

## 2026-12-07 · Housekeeping 1/3 · ignore deno.lock · APPROVE

- .gitignore: `/deno.lock` (Deno remote-module lock for supabase/functions; nothing reads it).
- AGENTS.md (Next.js 16 `next dev` block) and .env.example left untracked: owner's call.
- Checks: lint 0/0, typecheck clean, unit 727/727.

## 2026-12-07 · Stage 7 · Test sheet mapping (job 2) · round 1 FIX

- docs/test-sheet-doctor-dashboard.md: 29 FRs + NFR-01–04 → spec › test → 7 Dec results
  (e2e 166/166, unit 727/727, access 12/12); FR_DAU_01–05 unit only, e2e planned (job 3).
- Findings: two titles shortened with "…"; four §7.1 safeguards missing; FR_PAT_03 component and
  FR_DAP_05 unit tests missing; FR_DAP_04 live-cancel component test not cited; FR_WMO_02
  describe › test references merged. All fixed. "T.I.M.E. values on Notes": no test exists (the
  website shows no T.I.M.E. values); marked as a gap for the owner.
- Checks: lint 0/0, typecheck clean, unit 727/727, prettier clean.
- Round 2 FIX: banned-text row missed "Booked" (plan §3 decision 28.1) and the second test title
  ("no banned text: <name>, every tab and wound site"). Fixed.
- Round 3: APPROVE (lint 0/0, typecheck clean, unit 727/727). Committed.

## 2026-12-07 · T.I.M.E. assessment section (plan §3 decision 45) · round 1 FIX

- Built: data/assessments.ts (+ Supabase and sample repos, fixtures), TimeAssessmentPanel (disclosure,
  collapsed by default; loading / error / empty / ready; reuses the tissue bar and legend),
  NotesTab wiring (open state kept in the tab; refetch on a new check), gallery entry, copy.
- Docs: plan §3 decision 45 and an architecture §11 row (~/VerdaSense/design, owner commits);
  backlog "live T.I.M.E. updates"; test sheet safeguard row.
- Finding: an e2e regex used plain spaces where formatDate uses U+00A0. Fixed (`\s`).
- Checks: lint 0/0, typecheck clean, unit 741/741 (was 727), sandbox build OK. E2e: owner's run.
- Re-run after the fix: one run under machine load (load average ~50) took 947 s and timed out
  "switching tab: asks; Keep editing…" at 5 s; alone it passes in 103 ms. Clean re-run: lint 0/0,
  typecheck clean, unit 741/741 in 60 files (16 s).
- Round 2: APPROVE, no findings. Advisor's own runs under load (15–40) hit stalled-process
  timeouts (~102 s on a 5 s limit, incl. an unrelated Tabs test); one clean full run 741/741, and the
  T.I.M.E. tests pass alone (27–206 ms). E2e pending the owner's run.

## 2026-12-10 · Stage 7 · Access row 13 (assessments, recommendations) · APPROVE

- checks.mjs: setup writes, per patient (service_role), a time_assessments row → retrieval
  snapshot → recommendation snapshot (the guard needs the retrieval row first). Row 13: doctor
  reads A and B in both tables (≥1 each); patient B reads 0 of A's; anon refused (42501).
- Inserts checked against the live dump's constraints, guards and grants. Not run: the local stack
  is stopped and Docker is out of the sandbox; owner runs it (expect 13/13).
- Checks: lint 0/0, typecheck clean, unit 741/741, node --check OK.

## 2026-12-10 · Stage 7 · Access 13/13 docs + recommendation contract · round 1

- A (access-checks.md regenerated by the owner's 13/13 run; test sheet updated): APPROVE. Committed.
- B (docs/recommendation-contract.md): FIX. (1) reload list missing note save/edit and
  remount/reconnect after 30 s; (2) zod validates every row before status, so malformed JSON shows
  failed for any status; (3) optional: the DB forbids ready with a null recommendation. All fixed.
- Checks: lint 0/0, typecheck clean, unit 741/741.
- B round 2: APPROVE, no findings (lint 0/0, typecheck clean, unit 741/741). Committed.

## 2026-12-10 · Stage 7 · e2e count recorded · APPROVE

- Owner's e2e run: 172/172 (1.2 min), = 166 + 3 T.I.M.E. tests × 2 browsers. Test sheet header
  updated. Docs only: lint 0/0, typecheck clean, unit 741/741. Stage 7 gate: owner's sign-off.

## 2026-12-10 · Owner fix · "/" redirects (signed in → /patients, signed out → /sign-in) · APPROVE

- Proxy treats "/" like a dashboard route, then sends an active doctor to /patients; app/page.tsx
  is the fallback (sample → /patients, else → /sign-in). Home's dev gallery link removed (§8 note).
- Tests: home.test.ts (3), proxySession "/" (2), devLinks home test merged; smoke.spec rewritten
  (prod → /sign-in, sample → /patients); prod-no-dev keeps its 404s, gallery check asserts /sign-in.
- Checks: lint 0/0, typecheck clean, unit 745/745, sandbox build OK. E2e: owner (expect 174).
- Optional nit taken: dropped "(cookies kept)" from a test name that didn't assert cookies.

## 2026-12-11 · Stage 7 signed off · e2e 174/174

- Stage 7 signed off by the owner on 10 Dec 2026 (recorded here 11 Dec).
- Owner's 11 Dec run after the "/" redirect fix: `npm run build` OK, e2e 174/174 (1.5 min).
  Test sheet header updated. Docs only; unit 745/745 unchanged. Owner runs the live smoke test.

## 2026-12-14 · Live smoke test signed off

- Owner reports the live smoke test (Vercel deployment, hosted Supabase) passed the other
  day (exact date not given) and signs it off on 14 Dec 2026. Test sheet "Runs" updated. Docs only.
- Checks: lint 0/0, typecheck clean, unit 745/745 (61 files).
- Round 1 ASK_OWNER: "completed" vs "passed", run date, and whether today's Patients error
  blocks the sign-off.
- Separate open issue, 14 Dec: the live Patients page shows "Couldn't load patient data".
  Not yet diagnosed; the owner is checking the Network tab (refused request vs. a `wounds` row
  the website's schema rejects, e.g. `tissue_composition` stored as a JSON string).
- Owner confirmed recording it as passed: the run came before the first bad row (11 Dec 16:43
  UTC), and today's error is a separate fix, not a blocker.

## 2026-12-14 · Fix · live Patients page: "Couldn't load patient data"

- Cause (owner's checks): every request 200; 7 `wounds` rows (11–12 Dec) have
  `tissue_composition = {}`, inserted by hand by a friend of the owner (not by the patient app,
  which never writes `{}`). The zod schema rejected `{}`, and one failed row failed the roster.
- Fix: data/checks.ts reads tissue_composition like the app's `tryParse`: a JSON string is
  decoded; anything not the full shape (`{}`, blank or invalid string) is null (no tissue bar,
  area "—"). Any other malformed row still fails the screen (owner decision below).
- Tests: parsers (tissue shapes, JSON string), repositories ({} loads; other bad row fails).
- Not done (owner's call): a CHECK constraint on wounds.tissue_composition; cleaning the 7 rows.
- Checks: lint 0/0, typecheck clean, unit 751/751, sandbox build OK.
- Round 1 FIX: (1) a JSON string in tissue_composition must be decoded as the app's tryParse
  does, not read as null: fixed (decodeJsonString; blank or invalid → null; tests +4, unit
  754/754). (2) Dropping a malformed row is silent: its note disappears from Notes, roster
  counts change, and if it is the earliest calibrated check of the latest run the
  totalReduction baseline moves. Put to the owner: keep the drop or fail loudly.
- Owner decision (14 Dec): a row malformed in any other way keeps failing the screen ("Show
  error"), never dropped silently. parseWoundRows removed; repositories.ts unchanged.
- Round 2 checks: lint 0/0, typecheck clean, unit 753/753 (61 files).
- Round 2: APPROVE, no findings (advisor: lint 0/0, typecheck clean, unit 753/753). Committed.

## 2026-12-15 · Owner e2e and redeploy after the tissue_composition fix

- Owner's run: e2e 174/174 (unchanged count; no screen changed). Test sheet "Runs" updated.
- Owner pushed main (origin at 2de5f65). The push did not trigger a Vercel build; the owner
  deployed `main` from the Vercel dashboard (Create Deployment), checked the live Patients
  page and reported "looks good now".
- Docs only: lint 0/0, typecheck clean, unit 753/753 unchanged.
- Round 1 FIX: log stated a result in my words and did not say who pushed. Both reworded.
- Round 2: APPROVE, no findings (lint 0/0, typecheck clean, unit 753/753). Committed.
