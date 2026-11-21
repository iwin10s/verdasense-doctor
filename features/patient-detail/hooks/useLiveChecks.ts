'use client';

/**
 * Live checks for one patient (architecture §2.9): refetch in place and say so
 * with a Toast; View selects the new check. The selected check, the open
 * profile panel and the tab never change on their own.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useToast } from '@/components';
import { repositories } from '@/data/source';
import type { Check } from '@/data/types';
import { detailCopy } from '@/features/patient-detail/copy';
import { detailKeys } from '@/features/patient-detail/queries';
import { woundSiteLabel, woundSiteOf } from '@/lib/measurement';

export interface LiveChecksHandlers {
  /** Called first, before the data refreshes (pin the current selection). */
  onArrive: () => void;
  /** The Toast's View: select the new check. */
  onView: (check: Check) => void;
}

export function useLiveChecks(
  patientId: string,
  patientName: string | null,
  handlers: LiveChecksHandlers,
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const latest = useRef({ patientName, handlers });
  useEffect(() => {
    latest.current = { patientName, handlers };
  });
  useEffect(() => {
    let unsubscribe = () => {};
    let active = true;
    void repositories().then((repos) => {
      if (!active) return;
      unsubscribe = repos.live.subscribe((event) => {
        if (event.kind !== 'check-added' || event.check.patientId !== patientId) return;
        const { check } = event;
        latest.current.handlers.onArrive();
        void queryClient.invalidateQueries({ queryKey: detailKeys.all(patientId) });
        toast({
          tone: 'info',
          message: detailCopy.liveCheck(
            latest.current.patientName ?? detailCopy.unnamedPatient,
            woundSiteLabel(woundSiteOf(check)),
          ),
          action: { label: detailCopy.view, onClick: () => latest.current.handlers.onView(check) },
        });
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [patientId, queryClient, toast]);
}
