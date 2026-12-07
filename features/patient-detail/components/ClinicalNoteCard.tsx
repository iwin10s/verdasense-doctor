'use client';

/**
 * The one clinical note on a check (Stitch "Patient Detail - Notes Tab" and
 * "… - Note Saved"; FR_REC_03, FR_REC_05). With no note: the composer. With a
 * note: the saved note and Edit. The text being written lives in this card's
 * form state, so live updates (refetches) never clear it; the screen keeps
 * the check pinned while a live check arrives.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, ClipboardList, Info, Pencil, PenLine } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { Button, InfoBanner, StatusChip, TextField, useToast, WoundThumbnail } from '@/components';
import { NOTE_MAX_LENGTH } from '@/data/notes';
import { detailCopy } from '@/features/patient-detail/copy';
import { useSaveNote } from '@/features/patient-detail/hooks/useNotes';
import type { CheckSummaryView, NoteView } from '@/features/patient-detail/model';
import { useUnsavedNote } from '@/features/patient-detail/unsavedNote';
import { clearDraft, DRAFT_SAVE_MS, readDraft, writeDraft } from '@/lib/noteDrafts';

const copy = detailCopy.notes;

const schema = z.object({
  body: z.string().trim().min(1, copy.required).max(NOTE_MAX_LENGTH, copy.tooLong(NOTE_MAX_LENGTH)),
});
type Values = z.input<typeof schema>;

export interface ClinicalNoteCardProps {
  patientId: string;
  patientName: string;
  check: CheckSummaryView;
  thumbnailSrc: string | null;
  thumbnailLoading: boolean;
  note: NoteView | null;
  /** "Dr. Aria" and "Wound care" for the signature strip. */
  signedBy: string | null;
  specialty: string | null;
  /** Open in edit mode (Edit from the previous notes list). */
  startEditing?: boolean;
}

export function ClinicalNoteCard({
  patientId,
  patientName,
  check,
  thumbnailSrc,
  thumbnailLoading,
  note,
  signedBy,
  specialty,
  startEditing = false,
}: ClinicalNoteCardProps) {
  const toast = useToast();
  const save = useSaveNote(patientId);
  // A draft left by Back/Forward or a reload comes back (decision 37).
  const [restored] = useState(() => {
    const draft = readDraft(check.checkId);
    return draft !== null && draft.trim() !== (note?.body ?? '').trim() ? draft : null;
  });
  const [editing, setEditing] = useState(note === null || startEditing || restored !== null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { body: restored ?? note?.body ?? '' },
  });
  const body = useWatch({ control: form.control, name: 'body' });
  // Unsaved text: tab, site, link and Sign out ask before dropping it.
  const { setDirty, wasDiscarded } = useUnsavedNote();
  const dirty = editing && (body ?? '').trim() !== (note?.body ?? '').trim();
  useEffect(() => {
    setDirty(dirty, check.checkId);
  }, [dirty, setDirty, check.checkId]);
  useEffect(() => () => setDirty(false, null), [setDirty]);

  // Draft autosave while typing (debounced), flushed when the card goes away
  // (Back/Forward unmounts it before the timer fires).
  const latest = useRef({ dirty, body });
  useEffect(() => {
    latest.current = { dirty, body };
    const timer = setTimeout(() => {
      if (dirty) writeDraft(check.checkId, body ?? '');
      else clearDraft(check.checkId);
    }, DRAFT_SAVE_MS);
    return () => clearTimeout(timer);
  }, [dirty, body, check.checkId]);
  useEffect(
    () => () => {
      if (latest.current.dirty && !wasDiscarded(check.checkId))
        writeDraft(check.checkId, latest.current.body ?? '');
    },
    [check.checkId, wasDiscarded],
  );

  // Built per submit (not during render), so the ref is only read in the handler.
  const onSubmit = (e: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(async ({ body: text }) => {
      try {
        await save.mutateAsync({ checkId: check.checkId, body: text });
        clearDraft(check.checkId);
        latest.current = { dirty: false, body: text };
        toast({ tone: 'success', message: copy.saved(patientName) });
        setEditing(false);
      } catch {
        // The error banner shows; the text stays in the form.
      }
    })(e);
  const onCancel = () => {
    clearDraft(check.checkId);
    latest.current = { dirty: false, body: note?.body ?? '' };
    save.reset();
    form.reset({ body: note?.body ?? '' });
    if (note) setEditing(false);
  };

  return (
    <section
      aria-label={copy.noteTitle}
      className="flex flex-col gap-smd rounded-lg border border-border bg-surface p-md"
    >
      <div className="flex flex-col gap-sm border-b border-border pb-smd">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex items-center gap-sm">
            <h2 className="text-title-md text-heading">{copy.noteTitle}</h2>
            <StatusChip tone="primary" icon={ClipboardList} label={copy.onePerCheck} />
          </div>
          {editing || !note ? (
            check.date && (
              <span className="text-label-sm text-secondary">{copy.check(check.date)}</span>
            )
          ) : (
            // Saved note: Edit sits top right (Stitch "Patient Detail - Note Saved").
            <Button
              variant="secondary"
              size="sm"
              icon={Pencil}
              aria-label={copy.editNote}
              onClick={() => setEditing(true)}
            >
              {copy.edit}
            </Button>
          )}
        </div>
        <div className="flex items-center gap-sm rounded-lg border border-border bg-surface-subtle p-xs">
          <WoundThumbnail
            size="sm"
            src={thumbnailSrc}
            loading={thumbnailLoading}
            alt={detailCopy.checkPhoto(check.date ?? '')}
          />
          <div className="flex min-w-none flex-col">
            {check.dateTime && (
              <span className="flex items-center gap-xs text-label-md text-heading">
                <Camera aria-hidden className="size-icon-sm shrink-0 text-primary" />
                {copy.checkPhoto(check.dateTime)}
              </span>
            )}
            <span className="text-label-sm text-secondary">
              {[check.site, check.area, check.tissueLabel].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
      </div>

      {editing ? (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-smd">
          {restored !== null && <InfoBanner tone="info">{copy.draftRestored}</InfoBanner>}
          <TextField
            kind="multiline"
            label={copy.fieldLabel}
            hideLabel
            placeholder={copy.placeholder}
            maxLength={NOTE_MAX_LENGTH}
            error={form.formState.errors.body?.message ?? null}
            {...form.register('body')}
            value={body}
          />
          {signedBy && (
            <div className="flex items-center justify-between gap-sm rounded-lg border border-border bg-surface-subtle px-sm py-xs text-label-sm">
              <span className="flex items-center gap-xs text-body">
                <PenLine aria-hidden className="size-icon-sm shrink-0 text-primary" />
                {copy.signedBy(signedBy)}
              </span>
              {specialty && <span className="text-secondary">{specialty}</span>}
            </div>
          )}
          {save.isError && <InfoBanner tone="danger">{copy.saveFailed}</InfoBanner>}
          {/* Side by side from 1280px; narrower cards stack (the text squeezed at 1024px). */}
          <div className="flex flex-col justify-between gap-sm xl:flex-row xl:items-center">
            <p className="flex items-start gap-xs text-body-sm text-secondary">
              <Info aria-hidden className="mt-2xs size-icon-sm shrink-0 text-primary" />
              {check.date ? copy.attachInfo(check.date) : copy.willSee}
            </p>
            <div className="flex shrink-0 items-center gap-sm self-end xl:self-auto">
              <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
                {copy.cancel}
              </Button>
              <Button type="submit" size="sm" loading={save.isPending}>
                {copy.save}
              </Button>
            </div>
          </div>
        </form>
      ) : (
        note && (
          <div className="flex flex-col gap-smd">
            <div className="rounded-lg border border-border bg-surface-subtle p-md">
              <p className="text-body-md whitespace-pre-line text-body">{note.body}</p>
            </div>
            {/* Wraps instead of overflowing: the saved/edited line moves under
                the signed-by line when both don't fit (1024px, long names). */}
            <div className="flex flex-wrap items-baseline justify-between gap-x-md gap-y-xs text-body-sm text-secondary wrap-anywhere">
              <span className="min-w-none">
                {copy.canSee}
                {note.author && (
                  <>
                    {' · '}
                    <span className="font-semibold text-body">{copy.signedBy(note.author)}</span>
                  </>
                )}
              </span>
              <span className="min-w-none text-label-sm">
                {note.editedAt
                  ? copy.editedBy(note.editedBy, note.lastSaved)
                  : copy.savedAt(note.lastSaved)}
              </span>
            </div>
          </div>
        )
      )}
    </section>
  );
}
