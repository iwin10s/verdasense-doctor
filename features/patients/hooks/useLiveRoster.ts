'use client';

/**
 * Live updates on the roster (architecture §2.9): a new check refreshes the
 * roster in place (query invalidation, no reload) and a Toast says so, with
 * View to open that patient. The search, page and scroll stay as they are.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useToast } from '@/components';
import { repositories } from '@/data/source';
import { patientsCopy } from '@/features/patients/copy';
import { patientKeys } from '@/features/patients/queries';
import type { RosterRow } from '@/features/patients/roster';
import { woundSiteLabel, woundSiteOf } from '@/lib/measurement';

export function useLiveRoster() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const router = useRouter();
  useEffect(() => {
    let unsubscribe = () => {};
    let active = true;
    void repositories().then((repos) => {
      if (!active) return;
      unsubscribe = repos.live.subscribe((event) => {
        // Another doctor's note flips the review chip: refetch in place only
        // (a Toast per note on the roster would be noise; the detail screen
        // announces it).
        if (event.kind === 'note-changed') {
          void queryClient.invalidateQueries({ queryKey: patientKeys.all });
          return;
        }
        if (event.kind !== 'check-added') return;
        const { check } = event;
        void queryClient.invalidateQueries({ queryKey: patientKeys.all });
        const rows = queryClient.getQueryData<RosterRow[]>(patientKeys.roster());
        const name =
          rows?.find((r) => r.id === check.patientId)?.name ?? patientsCopy.unnamedPatient;
        toast({
          tone: 'info',
          message: patientsCopy.liveCheck(name, woundSiteLabel(woundSiteOf(check))),
          action: {
            label: patientsCopy.view,
            onClick: () => router.push(`/patients/${check.patientId}`),
          },
        });
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient, toast, router]);
}
