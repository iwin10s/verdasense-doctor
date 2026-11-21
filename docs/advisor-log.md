# Advisor log

One entry per advisor round (CLAUDE.md "Advisor loop"): date, step, verdict,
findings, lint / type / test counts, and what changed.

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
