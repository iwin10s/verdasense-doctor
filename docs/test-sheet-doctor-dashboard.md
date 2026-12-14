# Requirements test sheet: "Doctor dashboard" tab

Plan §8 step 7. Requirements: report §5.3.2 (29 doctor FRs) and §5.4 (NFR-02,
NFR-03), mapped as in architecture §7.1. Paste the table below into the sheet's
"Doctor dashboard" tab.

Runs (owner's runs unless noted):

- **e2e:** Playwright (Chromium and WebKit; sample data): 166/166 on 7 Dec
  2026; 172/172 on 10 Dec (1.2 min), including the three T.I.M.E. tests;
  174/174 on 11 Dec (1.5 min), including the two "/" redirect smoke tests;
  174/174 on 15 Dec after the tissue_composition fix (2de5f65).
- **Unit and component:** Vitest, 741/741 passed (10 Dec; Claude's run).
- **Access:** `scripts/access/checks.mjs` on the local Supabase stack: 12/12
  plus 2 extra checks on 7 Dec; 13/13 plus 2 extra checks on 10 Dec, after
  row 13 was added (`docs/access-checks.md`).
- **Live smoke test:** manual pass on the Vercel deployment against the hosted
  Supabase project: passed (owner; run before 11 Dec 2026 16:43 UTC, exact date
  not given; signed off 14 Dec 2026).

"Spec › test" names the file and the exact test title. A test that runs on
both browsers counts once here. "Manual" marks a check done by eye.

| ID | Requirement (short) | Test type | Spec › test | Result (7–10 Dec 2026) |
|---|---|---|---|---|
| FR_DAU_01 | Log in with registered email and password | Unit; e2e planned | `features/auth/__tests__/auth.test.tsx` › Sign in (FR_DAU_01–03) › the sample doctor signs in and lands on /patients; the session is that doctor | Unit pass. E2e against local Supabase not yet written (planned) |
| FR_DAU_02 | Go to patient management after login | Unit; e2e planned | `features/auth/__tests__/auth.test.tsx` › Sign in (FR_DAU_01–03) › the sample doctor signs in and lands on /patients; the session is that doctor | Unit pass. E2e planned |
| FR_DAU_03 | Error message on incorrect credentials | e2e (sample) + unit; e2e on local Supabase planned | `tests/e2e/error-states.spec.ts` › NFR-03 wrong password: "Incorrect email or password" within 3 s; no session · `features/auth/__tests__/auth.test.tsx` › Sign in (FR_DAU_01–03) › empty or malformed fields: field messages, nothing sent | Pass (e2e 166/166, unit). Real-account e2e planned |
| FR_DAU_04 | Reset password by submitting registered email | Unit; e2e with the mail catcher planned | `features/auth/__tests__/auth.test.tsx` › Reset password and link sent (FR_DAU_04) › sends the link and confirms with the address typed; Back to sign in; Resend · `features/auth/__tests__/updatePassword.test.tsx` › Set a new password (/update-password, FR_DAU_04) › saves the new password, then offers Continue to the dashboard | Unit pass. Email delivery e2e planned |
| FR_DAU_05 | Log out, ending the session | Unit; e2e planned | `features/shell/__tests__/DashboardShell.test.tsx` › DashboardShell · Sign out › clears every note draft, then signs out (plan §3 decision 37) · `tests/supabase/proxySession.test.ts` › proxy session (architecture §2.10) › no session → /sign-in | Unit pass. E2e planned (Back and /patients don't reopen) |
| FR_PAT_01 | Roster of all patients in the clinic | e2e + unit | `tests/e2e/patients.spec.ts` › FR_PAT_01 roster: every patient, doctors excluded, §13 area, trend and note · `features/patients/__tests__/roster.test.ts` › FR_PAT_01: roster of all patients, values match §13 | Pass |
| FR_PAT_02 | Search patients by name | e2e + unit | `tests/e2e/patients.spec.ts` › FR_PAT_02 search by name; no match names no MRN; Clear search · `features/patients/__tests__/roster.test.ts` › FR_PAT_02: search by name | Pass |
| FR_PAT_03 | Patient profile with personal and clinic details | e2e + component | `tests/e2e/patients.spec.ts` › FR_PAT_03 profile panel: personal and clinic details; missing fields hide their line · `features/patient-detail/__tests__/PatientDetailScreen.test.tsx` › Patient detail · Checks tab › patient profile panel: rows from data, missing ones hidden, neutral clinic | Pass |
| FR_PAT_04 | Empty state when the clinic has no patients | e2e + component | `tests/e2e/patients.spec.ts` › FR_PAT_04 empty clinic: "No patients yet" · `features/patients/__tests__/PatientsScreen.test.tsx` › FR_PAT_04 empty clinic | Pass |
| FR_WMO_01 | Complete wound record history of a patient | e2e | `tests/e2e/checks.spec.ts` › FR_WMO_01 every check of the patient, newest first, per wound site | Pass |
| FR_WMO_02 | Thumbnails, upload dates and wound sizes per record | Component + unit | `components/wound/__tests__/Records.test.tsx` › WoundThumbnail › photo, missing and loading · `components/wound/__tests__/Records.test.tsx` › CheckListRow › thumbnail: loading while its image is on the way, missing only when there is none · `components/wound/__tests__/Records.test.tsx` › CheckListRow › shows the check and selects on click · `lib/measurement/__tests__/woundArea.test.ts` › boxArea (all cases) · `lib/measurement/__tests__/woundArea.test.ts` › mask area (all cases) | Pass |
| FR_WMO_03 | Record details incl. overlay image and wound area | e2e + component | `tests/e2e/checks.spec.ts` › FR_WMO_03 record details: Outline view, area and change; no change across a method change · `components/wound/__tests__/Records.test.tsx` › AreaDeltaChip | Pass |
| FR_WMO_04 | Tissue classification image when available | e2e | `tests/e2e/checks.spec.ts` › FR_WMO_04 tissue map view, or disabled with a message when there is none | Pass |
| FR_WMO_05 | Records update in real time on a new upload | e2e | `tests/e2e/checks.spec.ts` › FR_WMO_05 a new upload appears within 5 s, no reload; Toast; the selected check stays | Pass |
| FR_HEA_01 | Wound area progress chart over time | Component + unit | `components/wound/__tests__/WoundSizeChart.test.tsx` › FR_HEA_01: chart points equal the shown areas (§13 fixtures) › S1 steady healing: six points, each the check area; S4 one check: one point, 4.2 cm² | Pass |
| FR_HEA_02 | Tissue analysis timeline, chronological | e2e + unit | `tests/e2e/progress.spec.ts` › FR_HEA_02 tissue map timeline: oldest to newest with legend; checks without tissue marked · `features/patient-detail/__tests__/progressModel.test.ts` › timeline is oldest → newest (FR_HEA_02) | Pass |
| FR_HEA_03 | Healing status summary based on area trend | e2e + unit + component | `tests/e2e/progress.spec.ts` › FR_HEA_03 "Change since <baseline date>" with an arrow and a word; absent without a real trend · `lib/measurement/__tests__/areaTrendRules.test.ts` (ported app cases) · `components/wound/__tests__/AreaTrendBadge.test.tsx` › AreaTrendBadge | Pass |
| FR_HEA_04 | Filter progress data by wound type | e2e + component | `tests/e2e/progress.spec.ts` › FR_HEA_04 wound site chips switch summary, chart and timeline; "Unnamed wound" · `features/patient-detail/__tests__/PatientDetailScreen.test.tsx` › site chips switch the whole tab (FR_HEA_04) | Pass |
| FR_HEA_05 | Progress updates in real time on a new upload | e2e + component | `tests/e2e/progress.spec.ts` › FR_HEA_05 a new upload adds the chart point and timeline item within 5 s; the open panel stays open · `features/patient-detail/__tests__/PatientDetailScreen.test.tsx` › live check: new chart point and timeline item in place, tab and open panel kept (FR_HEA_05) | Pass |
| FR_REC_01 | AI dressing recommendation for the latest record | e2e + component + access | `tests/e2e/notes.spec.ts` › FR_REC_01, FR_REC_02 AI recommendation for the latest check: ready, withheld, failed, none · `components/wound/__tests__/Notes.test.tsx` › AiRecommendationCard · access checks row 13 (doctor reads both patients' recommendation snapshots and assessments; patient B none of A's; signed out refused) | Pass (e2e; access 13/13) |
| FR_REC_02 | AI disclaimer on the recommendation | e2e + component | `tests/e2e/notes.spec.ts` › FR_REC_01, FR_REC_02 AI recommendation for the latest check: ready, withheld, failed, none · `components/wound/__tests__/Notes.test.tsx` › AiRecommendationCard › ready: summary, dressing, reason, cautions, sources and the disclaimer | Pass |
| FR_REC_03 | Write a clinical note | e2e + component + access | `tests/e2e/notes.spec.ts` › FR_REC_03 write a note: save, Toast, the review chip flips; FR_REC_03 an empty note is not saved; FR_REC_03 a live update while typing keeps the text, its focus and the check (§2.9) · access checks rows 2, 6 (+ 6c) | Pass (e2e 166/166; access 13/13) |
| FR_REC_04 | Note saved and visible on the patient's dashboard and analysis screen | Access + patient app (Flutter) | access checks row 3 (patient A reads own notes only) · patient app: `DoctorNoteCard` on the Progress and Latest tabs (plan §7) | Access pass (13/13). Flutter tests: run in the patient app, not here |
| FR_REC_05 | Edit a previously written note | e2e + component + access | `tests/e2e/notes.spec.ts` › FR_REC_05 edit a note: new text, author unchanged, "Edited by" the editor · access checks rows 7, 8 | Pass (e2e; access 13/13) |
| FR_REC_03, FR_REC_05 (layout) | Note card footer at 1024px | e2e + manual | `tests/e2e/notes.spec.ts` › FR_REC_03, FR_REC_05 1024px: the note footer stays inside the card, in reading order; no sideways scroll | Pass. Manual: visual check at 1024px, done by the owner on 7 Dec |
| FR_DAP_01 | All clinic patients' appointments | e2e + component | `tests/e2e/appointments.spec.ts` › Upcoming: every entry with name, date, time and status; calendar merge (FR_DAP_01, 02, 05) · `features/appointments/__tests__/AppointmentsScreen.test.tsx` › Appointments (FR_DAP_01–05) | Pass |
| FR_DAP_02 | Name, date, time and status per entry | e2e | `tests/e2e/appointments.spec.ts` › Upcoming: every entry with name, date, time and status; calendar merge (FR_DAP_01, 02, 05); Past: Confirmed, Cancelled and Status unknown; split by Malaysia day (FR_DAP_02, 03) | Pass |
| FR_DAP_03 | Upcoming vs past distinguished | e2e + unit | `tests/e2e/appointments.spec.ts` › Past: Confirmed, Cancelled and Status unknown; split by Malaysia day (FR_DAP_02, 03) · `features/appointments/__tests__/model.test.ts` › Upcoming = today (MYT) and later, soonest first; Past = earlier, latest first (FR_DAP_03) | Pass |
| FR_DAP_04 | Patient changes reflected in real time | e2e + component + manual | `tests/e2e/appointments.spec.ts` › live change: new row in place within 5 s, Toast, the open panel stays open (FR_DAP_04) · `features/appointments/__tests__/AppointmentsScreen.test.tsx` › Appointments (FR_DAP_01–05) › live change (FR_DAP_04): the new row appears in place with a Toast; the open panel stays open; View opens it; live cancel: the Toast; the row leaves Upcoming (decision 41); an open panel stays open | Pass (new booking: e2e + component; cancel: component). Manual: the cancel and update Toasts in the browser |
| FR_DAP_05 | Synced Google Calendar data for the clinic | e2e + unit + access | `tests/e2e/appointments.spec.ts` › Upcoming: every entry with name, date, time and status; calendar merge (FR_DAP_01, 02, 05); Google Calendar fails (A6): the table stays, sync error with Retry (FR_DAP_05, NFR-03) · `features/appointments/__tests__/model.test.ts` › appointments model (A1–A6) › A4 calendar-only event added; A5 missing event flagged; others not flagged · access checks row 9 (patient → 403) and row 11 (signed out → 401) | Pass (e2e; unit; access 13/13) |
| NFR-02 | Works on Safari and Chrome | e2e | Every spec runs in the Playwright `chromium` and `webkit` projects (`playwright.config.ts`) | Pass (166/166 across both) |
| NFR-03 | Descriptive error within 3 s | e2e | `tests/e2e/error-states.spec.ts` › NFR-03 <screen> load error within 3 s, with a way to retry; NFR-03 wrong password: "Incorrect email or password" within 3 s; no session; NFR-03 sign-in and reset-link network errors within 3 s; NFR-03 a failed note save says so within 3 s and keeps the text; NFR-03 a failed password update says so within 3 s · `tests/e2e/appointments.spec.ts` › Google Calendar fails (A6): the table stays, sync error with Retry (FR_DAP_05, NFR-03) | Pass |
| NFR-01 | SUS > 72 and user survey | — | Not tested here: manual user study | Not tested here |
| NFR-04 | Flutter BLoC structure | — | Not tested here: patient app only | Not tested here |

## Safeguards (no requirement)

| Safeguard | Spec › test | Result (7–10 Dec 2026) |
|---|---|---|
| Non-doctor accounts are signed out | `tests/supabase/proxySession.test.ts` › signed in but not a doctor (or the check fails) → signed out, /sign-in | Unit pass. E2e planned |
| Signed-out `/patients` redirects to sign-in | `tests/supabase/proxySession.test.ts` › no session → /sign-in | Unit pass. E2e planned |
| `/update-password` after the reset link | `features/auth/__tests__/updatePassword.test.tsx` › Set a new password (/update-password, FR_DAU_04) | Unit pass. E2e planned |
| Banned text never shown ("MRN", "UMMC", "Healing trend", "Completed", "Default Wound", "HealingVision", "Booked") | `tests/e2e/banned-text.spec.ts` › no banned text: <state> · `tests/e2e/banned-text.spec.ts` › no banned text: <name>, every tab and wound site | Pass |
| Roster note-status chip | `features/patients/__tests__/roster.test.ts` › FR_PAT_01: roster of all patients, values match §13 › area, trend and note chip per patient (§13 S1–S8) | Pass |
| Tissue composition bars | `components/wound/__tests__/Records.test.tsx` › TissueCompositionBar › segments without text and an accessible summary summing to 100 | Pass |
| Tissue change in points ("+35 pts") | `lib/format/__tests__/format.test.ts` › formatTissueChange (website-only) › percentage points, never % | Pass |
| T.I.M.E. values on Notes (plan §3 decision 45) | `tests/e2e/notes.spec.ts` › T.I.M.E. assessment: collapsed by default; opens and closes by keyboard and mouse; the selected check's values · `tests/e2e/notes.spec.ts` › T.I.M.E. assessment: a check without one says so · `tests/e2e/notes.spec.ts` › T.I.M.E. assessment 1024px: open section stays inside the column; no sideways scroll · `components/wound/__tests__/TimeAssessmentPanel.test.tsx` › TimeAssessmentPanel · `data/__tests__/assessments.test.ts` › time_assessments → TimeAssessment · `features/patient-detail/__tests__/PatientDetailScreen.test.tsx` › Patient detail · Notes tab › T.I.M.E. assessment: a live check keeps it open, focused and on the selected check | Pass (unit 741/741; e2e 10 Dec; access row 13) |
| Loading states | `features/patients/__tests__/PatientsScreen.test.tsx` › Patients screen › loading: busy table with skeletons · `features/patient-detail/__tests__/PatientDetailScreen.test.tsx` › Patient detail · Checks tab › loading: busy skeleton · `components/wound/__tests__/Notes.test.tsx` › AiRecommendationCard › loading: busy with skeletons | Pass |
| No dev routes in production | `tests/e2e/prod-no-dev.spec.ts` › production build returns 404 for <route> | Pass |
| Row-level security and grants (plan §8.1) | `scripts/access/checks.mjs` rows 1–13 (+ 6c, 10b) | 13/13 (10 Dec) |
