-- 0003 · Doctor notes  (plan §4.4; plan §3 decisions 3, 35; FR_REC_03–05)
-- One note per check (wound_id unique). patient_id is stored so the
-- patient's read policy needs no join. Body 1–2000 characters after
-- trimming (decision 35). A doctor writes notes as themself; any active
-- doctor may edit any note's body (decision 3; FR_REC_05 "Edited by
-- Dr. Ben", author unchanged). Only the body can change through the API; a
-- trigger stamps who and when. No deletes.
-- Applied to Supabase by the owner on 22 Nov 2026. Verified by the owner's
-- pg_policies and column-grant output (docs/advisor-log.md, 22 Nov): the four
-- doctor_notes policies below exist (UPDATE = "doctors edit"), and
-- authenticated has SELECT + INSERT on every column and UPDATE on body only.
-- NEW table; it references wounds and auth.users but changes neither.

begin;

-- wound_id copies public.wounds.id's type (bigint, integer or uuid), as
-- p2c_time_assessments.sql does.
do $$
declare
  id_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into id_type
  from pg_attribute a
  where a.attrelid = 'public.wounds'::regclass and a.attname = 'id' and not a.attisdropped;
  if id_type is null then
    raise exception 'public.wounds.id not found: stop and check the schema.';
  end if;
  if id_type not in ('bigint', 'integer', 'uuid') then
    raise exception 'Unexpected public.wounds.id type %: stop and check the schema.', id_type;
  end if;

  execute format($ddl$
    create table public.doctor_notes (
      id          uuid primary key default gen_random_uuid(),
      wound_id    %s not null unique references public.wounds (id) on delete cascade,
      patient_id  uuid not null references auth.users (id) on delete cascade,
      doctor_id   uuid not null references public.doctors (user_id),
      body        text not null check (char_length(trim(body)) between 1 and 2000),
      created_at  timestamptz not null default now(),
      updated_at  timestamptz not null default now(),
      updated_by  uuid references public.doctors (user_id)
    )
  $ddl$, id_type);
end $$;

create index doctor_notes_patient_idx on public.doctor_notes (patient_id, created_at desc);

alter table public.doctor_notes enable row level security;

-- Patients read the notes on their own checks (FR_REC_04).
create policy "doctor_notes: patient reads own" on public.doctor_notes
  for select to authenticated
  using (patient_id = (select auth.uid()));

-- Doctors read every note (the Notes tab shows other doctors' notes).
create policy "doctor_notes: doctors read" on public.doctor_notes
  for select to authenticated
  using (public.is_doctor());

-- A doctor writes a note as themself, on a check that belongs to that patient.
create policy "doctor_notes: doctors insert own" on public.doctor_notes
  for insert to authenticated
  with check (
    public.is_doctor()
    and doctor_id = (select auth.uid())
    and exists (
      select 1 from public.wounds w
      where w.id = doctor_notes.wound_id and w.user_id = doctor_notes.patient_id
    )
  );

-- Any active doctor edits any note's body (decision 3; FR_REC_05); the
-- column grant below limits updates to body, the trigger stamps the editor.
create policy "doctor_notes: doctors edit" on public.doctor_notes
  for update to authenticated
  using (public.is_doctor())
  with check (public.is_doctor());

-- No delete policy: nobody deletes notes through the API.
revoke all on public.doctor_notes from anon, authenticated;
grant select, insert on public.doctor_notes to authenticated;
grant update (body) on public.doctor_notes to authenticated;

create or replace function public.doctor_notes_stamp_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  new.updated_by = (select auth.uid());
  return new;
end;
$$;

create trigger doctor_notes_stamp_edit
  before update on public.doctor_notes
  for each row execute function public.doctor_notes_stamp_edit();

commit;
