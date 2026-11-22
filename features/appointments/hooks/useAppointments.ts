'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useToast } from '@/components';
import { repositories } from '@/data/source';
import { appointmentsCopy as copy } from '@/features/appointments/copy';
import { appointmentKeys, fetchAppointments, fetchCalendar } from '@/features/appointments/queries';

export function useAppointments() {
  return useQuery({ queryKey: appointmentKeys.list(), queryFn: fetchAppointments, retry: false });
}

/** Refreshed on load and every few minutes (plan §6). */
export function useCalendar(range: { from: string; to: string } | null) {
  return useQuery({
    queryKey: appointmentKeys.calendar(range?.from ?? '', range?.to ?? ''),
    queryFn: () => fetchCalendar(range!.from, range!.to),
    enabled: range !== null,
    retry: false,
    refetchInterval: 5 * 60 * 1000,
  });
}

/**
 * Live appointment changes (FR_DAP_04): refetch in place, announce with a
 * Toast; View opens that appointment. The open panel stays open.
 */
export function useLiveAppointments(
  describe: (id: string, change: 'inserted' | 'updated') => Promise<string | null>,
  onView: (id: string) => void,
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const latest = useRef({ describe, onView });
  useEffect(() => {
    latest.current = { describe, onView };
  });
  useEffect(() => {
    let unsubscribe = () => {};
    let active = true;
    void repositories().then((repos) => {
      if (!active) return;
      unsubscribe = repos.live.subscribe((event) => {
        if (event.kind !== 'appointment-changed') return;
        void (async () => {
          await queryClient.invalidateQueries({ queryKey: appointmentKeys.all });
          const text = await latest.current.describe(event.appointmentId, event.change);
          if (!text || !active) return;
          toast({
            tone: 'info',
            message: text,
            action: { label: copy.view, onClick: () => latest.current.onView(event.appointmentId) },
          });
        })();
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient, toast]);
}
