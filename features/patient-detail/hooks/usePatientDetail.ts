'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { Check } from '@/data/types';
import {
  detailKeys,
  fetchCheckImages,
  fetchPatientBundle,
} from '@/features/patient-detail/queries';

export function usePatientBundle(patientId: string) {
  return useQuery({
    queryKey: detailKeys.bundle(patientId),
    queryFn: () => fetchPatientBundle(patientId),
    retry: false,
  });
}

/** Signed image URLs for these checks (photo, outline, tissue map). */
export function useCheckImages(patientId: string, checks: readonly Check[]) {
  return useQuery({
    queryKey: detailKeys.images(
      patientId,
      checks.map((c) => c.id),
    ),
    queryFn: () => fetchCheckImages(checks),
    enabled: checks.length > 0,
    // A live check changes the key; keep showing the current images meanwhile.
    placeholderData: keepPreviousData,
  });
}
