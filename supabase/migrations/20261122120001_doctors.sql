-- 0001 · Doctors and is_doctor()  (plan §4.1; plan §3 decisions 1, 2)
-- Single clinic: every active doctor is a doctor of the one clinic, so there
-- is no clinic_id anywhere. Doctors are added by an admin with SQL (no
-- writes through the API). Patients may read doctors' names, because the
-- patient app shows "Dr. <display_name>" on notes (FR_REC_04).
-- NEW table; nothing here changes a table the patient app already uses.

begin;

create table public.doctors (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 100),
  specialty    text check (specialty is null or char_length(specialty) <= 100),
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);

alter table public.doctors enable row level security;

-- True when the caller is an active doctor. SECURITY DEFINER so policies on
-- other tables can call it without granting access to doctors itself;
-- empty search_path so it can't be hijacked.
create or replace function public.is_doctor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.doctors d
    where d.user_id = (select auth.uid()) and d.active
  );
$$;
revoke execute on function public.is_doctor() from public, anon;
grant  execute on function public.is_doctor() to authenticated;

-- Any signed-in user reads doctors' names; anon reads nothing.
create policy "doctors: read" on public.doctors
  for select to authenticated using (true);

revoke all on public.doctors from anon, authenticated;
grant select (user_id, display_name, specialty, active) on public.doctors to authenticated;

commit;

-- Adding a doctor (stage 5 step 2, ask-first; not part of this migration):
-- insert into public.doctors (user_id, display_name, specialty)
-- values ('<auth user id>', '<name>', '<specialty>');
-- The roster excludes doctors by query (plan §4.2 option A); the website's
-- patients query reads users where user_id not in (select user_id from doctors).
