'use client';

/**
 * Notes tab (FR_REC_01–05; Stitch "Patient Detail - Notes Tab", "… - Note
 * Saved", "… - No AI Recommendation"): the latest check's AI recommendation,
 * the clinical note on the selected check (default: the latest) and the notes
 * on this wound's other checks.
 */
import { useState } from 'react';

import { AiRecommendationCard, DoctorNoteCard } from '@/components';
import type { Check, Doctor, DoctorNote } from '@/data/types';
import { ClinicalNoteCard } from '@/features/patient-detail/components/ClinicalNoteCard';
import { detailCopy } from '@/features/patient-detail/copy';
import { useRecommendation } from '@/features/patient-detail/hooks/useNotes';
import { useCheckImageState } from '@/features/patient-detail/hooks/usePatientDetail';
import { checkSummary, noteFor, notesCount, previousNotes } from '@/features/patient-detail/model';
import { formatDoctorName } from '@/lib/format';
import type { WoundSiteSummary } from '@/lib/measurement';

const copy = detailCopy.notes;

export interface NotesTabProps {
  patientId: string;
  patientName: string;
  site: WoundSiteSummary;
  notes: readonly DoctorNote[];
  doctors: readonly Doctor[];
  me: Doctor;
  /** The check the note belongs to (URL `check`, else the latest). */
  selectedId: string;
  onSelect: (checkId: string) => void;
}

export function NotesTab({
  patientId,
  patientName,
  site,
  notes,
  doctors,
  me,
  selectedId,
  onSelect,
}: NotesTabProps) {
  const { imagesOf, loadingFor } = useCheckImageState(patientId, site.checks as Check[]);
  const latest = checkSummary(site, site.checks[0]!.id);
  const target = checkSummary(site, selectedId);
  const recommendation = useRecommendation(patientId, latest.checkId);
  const [editRequest, setEditRequest] = useState<string | null>(null);
  const others = previousNotes(site, notes, doctors, target.checkId);
  const rec = recommendation.data;
  const state = recommendation.isPending
    ? 'loading'
    : recommendation.isError
      ? 'failed'
      : rec!.state;

  return (
    <div className="flex flex-col items-start gap-md lg:flex-row">
      <AiRecommendationCard
        className="w-full shrink-0 lg:w-list-col"
        state={state}
        checkDate={latest.date}
        summary={{
          thumbnailSrc: imagesOf(latest.checkId)?.photo ?? null,
          area: latest.area,
          tissue: latest.tissueLabel ? { kind: 'granulation', label: latest.tissueLabel } : null,
        }}
        categories={rec?.categories}
        reason={rec?.reason}
        cautions={rec?.cautions}
        onRetry={() => void recommendation.refetch()}
      />
      <div className="flex w-full min-w-none flex-1 flex-col gap-md">
        <ClinicalNoteCard
          key={target.checkId}
          patientId={patientId}
          patientName={patientName}
          check={target}
          thumbnailSrc={imagesOf(target.checkId)?.photo ?? null}
          thumbnailLoading={loadingFor(target.checkId)}
          note={noteFor(site, notes, doctors, target.checkId)}
          signedBy={formatDoctorName(me.displayName)}
          specialty={me.specialty}
          startEditing={editRequest === target.checkId}
        />
        <section
          aria-label={copy.previousTitle}
          className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface"
        >
          <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-md py-sm">
            <h3 className="text-label-sm text-secondary uppercase">{copy.previousTitle}</h3>
            <span className="text-label-sm text-secondary">{notesCount(others.length)}</span>
          </div>
          {others.length === 0 ? (
            <p className="p-md text-body-sm text-secondary">{copy.noPrevious}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-divider">
              {others.map((n) => (
                <li key={n.checkId}>
                  <DoctorNoteCard
                    text={n.body}
                    notedAt={n.notedAt}
                    author={n.author}
                    checkDate={n.checkDate}
                    area={n.area}
                    editedBy={n.editedBy}
                    editedAt={n.editedAt}
                    thumbnailSrc={imagesOf(n.checkId)?.photo ?? null}
                    onEdit={() => {
                      setEditRequest(n.checkId);
                      onSelect(n.checkId);
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
