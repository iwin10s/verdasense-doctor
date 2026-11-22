-- 0005 · doctor_notes: insert only the four columns a doctor provides
-- (plan §4.4; decision 3; FR_REC_05). Written 22 Nov 2026 at the owner's
-- request; NOT applied (the owner applies it).
-- 0003 granted INSERT on the whole table, so a client could set id,
-- created_at, updated_at or updated_by on insert, and a new note could
-- claim "Edited by Dr. <someone else>" before any edit. After this:
-- id, created_at and updated_at take their defaults, updated_by stays null
-- until the stamp trigger sets it on the first edit. SELECT and UPDATE (body)
-- are unchanged; the RLS policies are unchanged.
-- NEW-table grant only; nothing the patient app uses is touched.
-- Verify after applying (expect INSERT on exactly body, doctor_id,
-- patient_id, wound_id; SELECT on all 8; UPDATE on body):
--   select privilege_type, column_name from information_schema.column_privileges
--   where table_schema = 'public' and table_name = 'doctor_notes'
--     and grantee = 'authenticated' order by privilege_type, column_name;

begin;

-- Revoking the table-level privilege also removes the per-column INSERT rows.
revoke insert on public.doctor_notes from authenticated;
grant insert (wound_id, patient_id, doctor_id, body) on public.doctor_notes to authenticated;

commit;
