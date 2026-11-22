'use client';

/**
 * Live doctor notes for one patient (architecture §2.9; realtime on
 * `doctor_notes`): another doctor's save or edit refetches in place and is
 * announced by a Toast; View opens that check's Notes. The doctor's own
 * saves are skipped (their save already says so). Nothing else changes: the
 * selected check, the tab, and a note being written keep their state.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useToast } from '@/components';
import { repositories } from '@/data/source';
import { detailCopy } from '@/features/patient-detail/copy';
import { detailKeys } from '@/features/patient-detail/queries';

export function useLiveNotes(
  patientId: string,
  patientName: string | null,
  meId: string | null,
  onView: (checkId: string) => void,
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const latest = useRef({ patientName, meId, onView });
  useEffect(() => {
    latest.current = { patientName, meId, onView };
  });
  useEffect(() => {
    let unsubscribe = () => {};
    let active = true;
    void repositories().then((repos) => {
      if (!active) return;
      unsubscribe = repos.live.subscribe((event) => {
        if (event.kind !== 'note-changed' || event.patientId !== patientId) return;
        if (event.editorId === latest.current.meId) return;
        void queryClient.invalidateQueries({ queryKey: detailKeys.bundle(patientId) });
        const { checkId } = event;
        toast({
          tone: 'info',
          message: detailCopy.liveNote(latest.current.patientName ?? detailCopy.unnamedPatient),
          action: { label: detailCopy.view, onClick: () => latest.current.onView(checkId) },
        });
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [patientId, queryClient, toast]);
}
