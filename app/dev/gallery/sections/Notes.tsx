'use client';

import { useState } from 'react';

import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import { AiRecommendationCard, Button, Dialog, DoctorNoteCard } from '@/components';
import { formatArea, formatDate, formatDateTime } from '@/lib/format';

// Neutral demo values; dates and areas built with lib/format. Sample data lives only in app/dev.
const PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#E2E8F0"/><ellipse cx="24" cy="24" rx="12" ry="8" fill="#F87171"/></svg>',
  );
const NOTED = new Date(Date.UTC(2026, 9, 7, 3, 30));
const EDITED = new Date(Date.UTC(2026, 9, 8, 2));
const CHECK = new Date(Date.UTC(2026, 9, 14, 2, 12));
const LONG =
  'Continue daily foam dressing changes; the wound shows good granulation with less fluid than last week. ' +
  'Keep the leg raised when sitting and send a new check in seven days, or sooner if the edges look red or swollen.';

function DialogDemo({ tone }: { tone: 'standard' | 'success' | 'destructive' }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const copy = {
    standard: {
      open: 'Standard',
      title: 'Note saved',
      message: 'The patient can see it in their app.',
    },
    success: {
      open: 'Success',
      title: 'Note saved',
      message: 'The patient can see it in their app.',
    },
    destructive: {
      open: 'Destructive',
      title: 'Discard this note?',
      message: 'The text you wrote will be lost.',
    },
  }[tone];
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        {copy.open}
      </Button>
      <Dialog
        open={open}
        tone={tone}
        title={copy.title}
        message={copy.message}
        onClose={close}
        secondaryAction={
          tone === 'destructive' ? (
            <Button variant="secondary" onClick={close}>
              Keep writing
            </Button>
          ) : undefined
        }
        primaryAction={
          tone === 'destructive' ? (
            <Button variant="destructive" onClick={close}>
              Discard note
            </Button>
          ) : (
            <Button fullWidth={tone === 'success'} onClick={close}>
              Done
            </Button>
          )
        }
      />
    </>
  );
}

export function NotesSection() {
  return (
    <GalleryGroup title="Notes">
      <GalleryBlock name="Dialog">
        <DialogDemo tone="standard" />
        <DialogDemo tone="success" />
        <DialogDemo tone="destructive" />
      </GalleryBlock>
      <GalleryBlock name="DoctorNoteCard">
        <div className="flex w-full flex-col divide-y divide-divider rounded-lg border border-border bg-surface">
          <DoctorNoteCard
            text="Continue daily foam dressing changes; wound showing good granulation with reduced fluid."
            notedAt={formatDateTime(NOTED)}
            author="Dr. Aria"
            checkDate={formatDate(NOTED)}
            area={formatArea(20.5, { calibrated: true })}
            editedBy="Dr. Ben"
            editedAt={formatDate(EDITED)}
            thumbnailSrc={PHOTO}
            onEdit={() => {}}
          />
          <DoctorNoteCard
            text={LONG}
            notedAt={formatDateTime(CHECK)}
            author="Dr. Aria"
            checkDate={formatDate(CHECK)}
            thumbnailSrc={PHOTO}
            onEdit={() => {}}
          />
          <DoctorNoteCard text="Author and date missing: those parts hide." thumbnailSrc={null} />
        </div>
      </GalleryBlock>
      <GalleryBlock name="AiRecommendationCard">
        <AiRecommendationCard
          className="w-list-col"
          state="ready"
          checkDate={formatDate(CHECK)}
          summary={{
            thumbnailSrc: PHOTO,
            area: formatArea(18.4, { calibrated: true }),
            tissue: { kind: 'granulation', label: '65% granulation' },
          }}
          categories={['Foam dressing']}
          reason="Suited to moderate fluid and mostly healthy tissue."
          cautions={['Change the dressing if it soaks through.']}
          sources={[{ ref: '1', title: 'Demo wound-care guideline', section: 'Dressing choice' }]}
        />
        <AiRecommendationCard className="w-list-col" state="none" checkDate={formatDate(CHECK)} />
        <AiRecommendationCard
          className="w-list-col"
          state="blocked"
          checkDate={formatDate(CHECK)}
        />
        <AiRecommendationCard className="w-list-col" state="failed" onRetry={() => {}} />
        <AiRecommendationCard className="w-list-col" state="loading" />
      </GalleryBlock>
    </GalleryGroup>
  );
}
