-- Stage 5 · preflight (READ ONLY). Run in the SQL editor before the
-- migrations in supabase/migrations/ and check each result. Nothing here
-- changes the database.

-- P1. wounds.id type (doctor_notes.wound_id copies it; bigint, integer or uuid).
select format_type(a.atttypid, a.atttypmod) as wounds_id_type
from pg_attribute a
where a.attrelid = 'public.wounds'::regclass and a.attname = 'id' and not a.attisdropped;

-- P2. The tables the doctor policies attach to must exist (expect 7 rows).
select table_name from information_schema.tables
where table_schema = 'public'
  and table_name in ('users', 'wounds', 'appointments', 'time_assessments',
                     'recommendation_snapshots', 'retrieval_snapshots', 'clinic_settings')
order by table_name;

-- P3. Nothing named doctors / doctor_notes / is_doctor yet (expect 0 rows).
select 'table' as kind, table_name as name from information_schema.tables
where table_schema = 'public' and table_name in ('doctors', 'doctor_notes')
union all
select 'function', proname from pg_proc
where pronamespace = 'public'::regnamespace and proname in ('is_doctor', 'doctor_notes_stamp_edit');

-- P4. Stored appointment statuses (expect only 'confirmed' and 'cancelled').
--     Backlog: an appointments status check is added only after this shows
--     those two values and every writer is verified (docs/advisor-log.md).
select status, count(*) from public.appointments group by status order by status;

-- P5. Realtime publication (migration 0004 adds only what is missing).
select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by tablename;

-- P6. Existing policies on the tables the patient app uses (unchanged by
--     these migrations; recorded so the before/after can be compared).
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where (schemaname = 'public' and tablename in ('users', 'wounds', 'appointments',
        'time_assessments', 'recommendation_snapshots', 'retrieval_snapshots'))
   or (schemaname = 'storage' and tablename = 'objects')
order by schemaname, tablename, policyname;
