# Doctor website backlog

Known v1 limitations and follow-ups for the VerdaSense Clinic doctor website.

## Known v1 limitations

### Two URL changes within one router update: the first is lost (navigation only)
- Patient detail, Patients and Appointments build each new URL from the params the page last
  rendered (`setParams` → `router.replace`). A second change before the first lands starts from
  the old URL and undoes the first.
- Affects only what is shown: tab, wound site, selected check, the live-check pin (Patient detail);
  search text and page (Patients); view and open appointment (Appointments).
- It never loses or misdirects a note: a save uses the check of the note card on screen
  (`ClinicalNoteCard` is keyed by that check), switching away from unsaved text asks first, and
  the draft is flushed per check. Worst case: an "Edit" on a previous note is reverted, and its
  editor may open later when that check is selected (with that check's own note).
- Repro: Patient detail → Checks, click another check and then the Notes tab within ~50 ms; Notes
  opens on the previously selected check (seen in e2e on WebKit, FR_REC_05, 7 Dec 2026).
- Fix when needed: build each change from the latest URL (`window.location.search`) instead of the
  rendered params.

### Live T.I.M.E. updates need `time_assessments` in `supabase_realtime`
- The Notes tab's T.I.M.E. section (plan §3 decision 45) refetches when a new check arrives and on
  window focus (after 30 s). The patient app saves the assessment after the check, once the patient
  confirms it, so an assessment confirmed later shows only on the next refetch.
- Fix (hosted SQL, owner's call; not applied):
  `alter publication supabase_realtime add table public.time_assessments;`
  then a live `assessment` event that refetches the check's assessment in place.
