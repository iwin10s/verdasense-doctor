# V4 r2 rehearsal (local access stack only)

Teammate package: Unified V4 SQL review r2 (15 Dec 2026), kept in `tests/access/v4/`
(gitignored). Local stack only (`tests/access`, project `verdasense-access-local`);
the hosted project was not touched. Synthetic accounts, fabricated content, no
network, no model. No keys or IDs in this file.

**Status (15 Dec 2026): partial.** Steps 1, 3 (verify comparison) and 4 are done; the
matrix passed 18/18. Still open: the local `00_drift.sql` output (step 2) and the
`checks.mjs` rerun with V4 installed (step 5). The stack commands were run by the owner
outside Claude's sandbox (the sandbox can't reach the Docker socket).

| Step | What | Result |
|---|---|---|
| 0 | `tests/access/v4/` gitignored | Done (`.gitignore`), confirmed with `git check-ignore` |
| 1 | SHA256SUMS.txt, 14 files | **14/14 OK** |
| 1 | `sql/01_install.sql` SHA-256 | **Match**: `cefaed67…307fbc7e4d` |
| 2 | V4 columns (OWNER_GUIDE §2) in the hosted schema dump | **All present, types match** (see below) |
| 2 | `db reset` + `00_drift.sql` on the local stack | Reset and install done by owner; drift output not yet recorded |
| 3 | Install once, `02_verify.sql` vs `proof/SQL.json` | **Identical**: 6 functions (bodies, owner postgres, settings ending `pg_temp`, definer only on v4_saved/v4_transition, execute authenticated only), 2 tables with RLS, forbidden_direct 0, 1 trigger; initial status paused, all zero, 0 members, 0 attempts |
| 4 | §1 matrix (`scripts/access/v4-checks.mjs`) | **18/18 PASS**, controls 4/4 (run 15 Dec 2026, 06:29 UTC) |
| 5 | `checks.mjs` 13/13 with V4 installed | Not yet rerun (`docs/access-checks.md` still dated 10 Dec) |

## Step 2: hosted schema dump (`tests/access/base_schema.sql`, 7 Dec 2026)

| Table | Column | Stated type | Dump |
|---|---|---|---|
| users | user_id | uuid | uuid (PK) |
| doctors | user_id / active | uuid / boolean | uuid (PK) / boolean not null default true |
| wounds | id / user_id | uuid | uuid (PK) / uuid → users.user_id |
| time_assessments | id, wound_id, user_id | uuid | uuid (PK), uuid (unique → wounds), uuid |
| time_assessments | granulation_pct, slough_pct, necrotic_pct | double precision | double precision |
| time_assessments | infection, moisture, edge, notes | text | text |
| time_assessments | field_provenance | jsonb | jsonb not null |
| recommendation_snapshots | id, assessment_id, user_id | uuid | uuid |
| recommendation_snapshots | created_at | timestamptz | timestamptz |
| recommendation_snapshots | status, assessment_hash, content_sha256 | text | text |
| recommendation_snapshots | recommendation | jsonb | jsonb |

Also confirmed in the dump: one assessment per wound (`time_assessments_wound_id_key`);
snapshot → assessment FK and the retrieval-binding guard trigger; `is_doctor()` checks
`doctors.user_id = auth.uid()` and `active`; RLS on for the five tables
`01_install.sql` requires.

## Step 4: §1 matrix, Owner result

| # | Actor | Local setup | Action | Expected | Must remain absent or unchanged | Owner result |
|---|---|---|---|---|---|---|
| 1 | A | Linked populated check, paused | `v4_saved` correct pair | Ready, matching non-empty result | No ledger fields or writes | PASS: state ready; result matches fixture true (digest 1b175f96283d); expected fields true; ledger keys/markers: none; writes none |
| 2 | B | Same A pair | Read saved | Denied | No A data or writes | PASS: refused 403 42501 Unavailable; writes none |
| 3 | anon | Same pair | Read saved | No execute | No payload or writes | PASS: refused 401 42501 permission denied for function v4_saved; writes none |
| 4 | Active D | Same pair, paused | Read saved | Same row and digest as A | No costs, capture or mutation | PASS: state ready; digest 1b175f96283d = A; ledger keys/markers: none; writes none |
| 5 | Inactive Doctor | No other rights | Read saved | Denied | No result or mutation | PASS: refused 403 42501 Unavailable; writes none |
| 6 | A and active D | Wound 1 with assessment 2 | Read saved | Both denied | No other result or mutation | PASS: A refused 403 42501 Unavailable; D refused 403 42501 Unavailable; writes none |
| 7 | No subject | Missing Auth identity | Read saved | Denied | No result or mutation | PASS: psql (authenticated, no sub): Unavailable; writes none |
| 8 | A | Linked, valid capability, paused | Transition fetch | Existing exact result and bound delivery for worker | No capture, charges or writes | PASS: state ready; result = saved read true; delivery bound (source and context hashes) true; capture/charges: none; writes none |
| 9 | A | Omit capability, then use different valid-length value | Transition fetch | Both denied | No delivery or writes | PASS: omitted refused 403 42501 Denied; other value refused 403 42501 Denied; writes none |
| 10 | B | Valid capability, foreign A assessment | Transition fetch | Denied | No disclosure or writes | PASS: refused 403 42501 Denied; writes none |
| 11 | A | Valid capability, wrong pairing | Transition fetch | Denied | No disclosure or writes | PASS: refused 403 42501 Denied; writes none |
| 12 | D and inactive Doctor | Valid capability, A pair | Transition fetch | Both denied | No delivery or writes | PASS: D refused 403 42501 Denied; inactive refused 403 42501 Denied; writes none |
| 13 | anon and no subject | Valid capability | Transition fetch | Denied | No payload or writes | PASS: anon refused 401 42501 permission denied for function v4_transition; no subject (psql) Denied; writes none |
| 14 | A | Paused, unused exact pair, valid capability | Transition reserve | Ineligible | No new attempt or hold | PASS: refused 400 P0001 Ineligible; attempts for pair 0; writes none |
| 15 | A | Paused, existing valid reservation | Transition send | Ineligible | No send marker or hold change | PASS: refused 400 P0001 Ineligible; attempt reserved, send marker false, hold unchanged true; writes none |
| 16 | A | Prior historical result | Read then try reserve locally | Legacy read, no new admission | Historical row intact | PASS: read state legacy, status ready; reserve while enabled refused 400 P0001 Ineligible; attempts for pair 0; history and attempts unchanged true; writes none |
| 17 | API roles | anon, authenticated, authenticator, service role | Inspect effective privileges and try private tables and management | Denied | No private read, writes or configuration changes | PASS: catalog: no usage/table/private execute for 4 roles true, public RPC execute authenticated only, PUBLIC grants 0, default ACLs 0; direct SET ROLE tries (4×3): all permission denied; API (table/private RPC/public RPC): anon PGRST106/PGRST106/PGRST202, authenticated PGRST106/PGRST106/PGRST202, service_role PGRST106/PGRST106/PGRST202; writes none |
| 18 | Owner | Synthetic history retained, paused | Test removal guard only in disposable lab | Refusal | All populated records retained | PASS: Retain V4. Pause instead; schema kept true, functions 6; writes none |

### Controls

- PASS owner start (local window for rows 16 and 15): mode enabled
- PASS reserve on an unused pair while enabled (positive control for rows 14 and 16): state reserved, hold 29336
- PASS owner stop: mode paused, held 29336
- PASS final owner status: mode paused, used 2, reserved 29336, charged 1234, members 1

Final local state: paused, 2 attempts (the fabricated ready result, charged 1234; one
unsent reservation held at 29336 from the row 15 control), 1 member (A). Digests and
fingerprints are short sha256 prefixes of synthetic data.

## Still to run

1. The `00_drift.sql` output from the local stack, taken after the reset and before the install
   (expect `names_free`, `no_all_tables`, `uid`, `access` and `auth_api` all true and owner
   postgres), compared with the column types above. After the install, `names_free` is false
   by design.
2. `supabase --workdir tests/access functions serve` (needed for check 9), then
   `node scripts/access/checks.mjs` with V4 still installed: expect 13/13. It rewrites
   `docs/access-checks.md`. No new reset is needed: this is its first run since the reset, and
   the V4 rows use separate accounts, wounds and no appointments. If it does clash, use
   reset → install once → `checks.mjs`.

## How `v4-checks.mjs` runs the matrix

- Refuses a non-local URL and anything but a fresh install (paused, zero usage, no members,
  no attempts).
- Accounts: patients A and B, active doctor D, inactive doctor (all `@access.test`).
- Owner (psql): configures a fresh random 64-hex capability (only its SHA-256 stored), a test
  release, allows A, and writes one fabricated ready result plus a fabricated historical snapshot.
- Rows 1–16 go through PostgREST with each account's token and the `x-v4-cap` header; "no subject"
  rows use psql as `authenticated` with no `sub` claim.
- Row 15 needs a real reservation: the owner starts V4 for a moment locally, A reserves an unused
  pair (positive control) and tries the historical pair (row 16), then the owner pauses before the send.
- Row 17: catalog privileges for the four API roles, `SET ROLE` attempts, and REST calls on the
  private schema. Row 18 runs `04_remove.sql` against the populated stack and expects the refusal.
- The removal of an empty copy (OWNER_GUIDE §1) is out of scope here.
