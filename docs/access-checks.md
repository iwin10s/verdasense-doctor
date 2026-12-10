# Access checks (plan §8.1)

Run on 2026-12-10 by `scripts/access/checks.mjs` against the local
Supabase stack (`tests/access`), whose schema is the live dump, untrimmed
(`tests/access/base_schema.sql` + `storage_policies.sql`): these are production's
policies, not a re-application of migrations 0001–0005. Differences between
the two: `docs/access-drift.md`. Test accounts only (@access.test); no real data.

**13/13 passed.**

Preflight (doctor_notes UPDATE for authenticated, local = production): table_wide_update=false, doctor_id=false, patient_id=false, body=true.

| # | As | Check | Expected | Actual | Result |
|---|---|---|---|---|---|
| 1 | Patient A | select patient B's wounds / notes | 0 rows | wounds 0 row(s), notes 0 row(s) | PASS |
| 2 | Patient A | insert into doctor_notes | refused (42501) | refused (42501) | PASS |
| 3 | Patient A | select own doctor_notes | own rows only (≥1) | 1 row(s), all own: true | PASS |
| 4 | Doctor | select users / wounds / appointments | all patients (A and B) | users 2 row(s), wounds 3 row(s), appointments 2 row(s) | PASS |
| 5 | Doctor | update wounds / appointments | refused, rows unchanged | wounds 0 row(s), appointments refused (42501), unchanged: true | PASS |
| 6 | Doctor | insert note for A's check with patient B's id | refused (42501) | refused (42501) | PASS |
| 7 | Doctor 2 | update Doctor 1's note | allowed; updated_by = Doctor 2, doctor_id unchanged | updated_by Doctor 2, doctor_id Doctor 1 | PASS |
| 8 | Doctor | update a note's doctor_id / patient_id | refused (42501, column grant) | doctor_id refused (42501), patient_id refused (42501), unchanged: true | PASS |
| 9 | Patient A | call list-clinic-events | 403 | 403 | PASS |
| 10 | Doctor | signed URL for a patient's photo | works (200) | HTTP 200 | PASS |
| 11 | Signed out (anon) | rows 1–10 reads, writes, function, storage | nothing | users 0 row(s), wounds 0 row(s), appointments 0 row(s), doctor_notes refused (42501), doctors refused (42501), note insert refused (42501), wound update 0 row(s), list-clinic-events 401, signed URL refused | PASS |
| 12 | Realtime | patient A subscribes to wounds | sees only own inserts | 1 own, 0 other | PASS |
| 13 | Doctor / Patient B / anon | read time_assessments and recommendation_snapshots | doctor: A and B (≥1 each); patient B: 0 of A's; anon: refused (42501) | time_assessments: doctor A 1 row(s) / B 1 row(s), patient B → A 0 row(s), anon refused (42501); recommendation_snapshots: doctor A 1 row(s) / B 1 row(s), patient B → A 0 row(s), anon refused (42501) | PASS |

## Extra checks (not counted)

| # | As | Check | Expected | Actual | Result |
|---|---|---|---|---|---|
| 6c | Doctor | insert note for A's check with A's id (control) | allowed | inserted | PASS |
| 10b | Patient B | signed URL for A's photo | refused | refused | PASS |

## Differences from production in the local stack

- No sign-up trigger: `on_auth_user_created` is on `auth.users`, which the
  `public` dump leaves out; the script writes the patients' `users` rows itself.
- Storage: only the live `storage.objects` policies are applied (RLS is on by
  default locally). If `db reset` fails with "must be owner of table objects",
  apply `tests/access/storage_policies.sql` as `supabase_admin` in the local
  database instead, then rerun.
- Realtime publication: `supabase db dump` leaves out publication membership,
  so the local `supabase_realtime` tables (wounds, appointments, doctor_notes)
  are mirrored from the hosted project's `pg_publication_tables` query (7 Dec
  2026), not taken from the dump (`scripts/access/livePublication.mjs`).
- Data: only the test rows this script creates; each run needs a fresh `db reset`.
- Grants: a local stack grants every new `public` table to anon and authenticated by
  default, and the dump doesn't revoke that, so prepare.mjs adds
  `00000000000001_live_grants.sql`: revoke those defaults, re-apply the dump's grants.

## Fixture findings

- Row 8 (7 Dec 2026): the first run failed (doctor_id / patient_id updated) because
  the local fixture had table-wide grants on doctor_notes (and every other table).
  Hosted, verified the same day: table_wide_update=false, doctor_id=false,
  patient_id=false, body=true, so production was correct and the failure was a
  local-fixture artifact. Fixed: the grants migration above; drift-report.mjs now
  compares the fixture's effective privileges with production's; checks.mjs refuses
  to run when the preflight differs from production.

## Patient app release item

Rows 1, 2, 3 and 12 also count as the patient app's **two-account RLS test**
(release checklist): patient A can't read or write patient B's data, and
Realtime delivers only A's own rows.
