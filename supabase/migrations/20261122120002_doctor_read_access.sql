-- 0002 · Doctor read access  (plan §4.3; plan §3 decisions 1, 4, 7)
-- ADDITIVE ONLY. Every policy here is a new permissive SELECT policy for
-- doctors. The patient app's own-row policies ("users: read own",
-- "wounds: read own", "appointments: read own", "appointments: cancel own",
-- the storage "own folder" policies, …) are not dropped or changed;
-- permissive policies are OR-ed, so patients keep exactly their access.
-- Single clinic: a doctor reads every patient, check and appointment.
-- Read-only: no doctor INSERT / UPDATE / DELETE on these tables
-- (appointments are view-only, decision 7). Measurements are never written;
-- the website derives area from total_pixels / pixelsPerCm² and never
-- reads the stored area column (CLAUDE.md domain rules).
-- TOUCHES TABLES THE PATIENT APP USES: users, wounds, appointments,
-- time_assessments, recommendation_snapshots, retrieval_snapshots,
-- storage.objects (new doctor policies only).

begin;

create policy "users: doctors read" on public.users
  for select to authenticated using (public.is_doctor());

create policy "wounds: doctors read" on public.wounds
  for select to authenticated using (public.is_doctor());

create policy "appointments: doctors read" on public.appointments
  for select to authenticated using (public.is_doctor());

create policy "time_assessments: doctors read" on public.time_assessments
  for select to authenticated using (public.is_doctor());

create policy "recommendation_snapshots: doctors read" on public.recommendation_snapshots
  for select to authenticated using (public.is_doctor());

create policy "retrieval_snapshots: doctors read" on public.retrieval_snapshots
  for select to authenticated using (public.is_doctor());

-- clinic_settings: already readable by every signed-in user (batch 8b);
-- the website reads the clinic name and address through that policy.

commit;

-- Storage: signed URLs for wound photos, outlines, tissue maps and profile
-- pictures. If the SQL editor refuses this ("must be owner of table
-- objects"), add the same policy in Dashboard → Storage → Policies, as
-- rls_policies.sql part B does.
create policy "app files: doctors read" on storage.objects
  for select to authenticated
  using (bucket_id in ('wound-images', 'profile-picture') and public.is_doctor());
