-- 0004 · Realtime  (plan §4.5; plan §3 decision 28.2; FR_WMO_05, FR_HEA_05, FR_DAP_04)
-- Realtime respects RLS, so the policies above decide who receives which
-- change. Adds only the tables that are missing from the publication.
-- TOUCHES the publication the patient app's .stream() calls use (wounds,
-- appointments): a table already in it is left alone.

do $$
declare
  t text;
begin
  foreach t in array array['wounds', 'appointments', 'doctor_notes'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
