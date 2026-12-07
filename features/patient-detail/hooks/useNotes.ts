'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  detailKeys,
  fetchAssessment,
  fetchRecommendation,
  saveNote,
} from '@/features/patient-detail/queries';
import { patientKeys } from '@/lib/queryKeys';

/** The latest saved AI recommendation for a check (FR_REC_01). */
export function useRecommendation(patientId: string, checkId: string) {
  return useQuery({
    queryKey: detailKeys.recommendation(patientId, checkId),
    queryFn: () => fetchRecommendation(checkId),
    retry: false,
  });
}

/**
 * The selected check's T.I.M.E. assessment (plan §3 decision 45). Refetched
 * when a live check arrives; data changes never touch the section's open state.
 */
export function useAssessment(patientId: string, checkId: string) {
  return useQuery({
    queryKey: detailKeys.assessment(patientId, checkId),
    queryFn: () => fetchAssessment(checkId),
    retry: false,
  });
}

/**
 * Saves the one note on a check (FR_REC_03, FR_REC_05), then refreshes this
 * patient and the roster (its review chip flips to "Note added").
 */
export function useSaveNote(patientId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ checkId, body }: { checkId: string; body: string }) =>
      saveNote({ patientId, checkId, body }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: detailKeys.all(patientId) }),
        queryClient.invalidateQueries({ queryKey: patientKeys.all }),
      ]);
    },
  });
}
