'use client';

import { useQuery } from '@tanstack/react-query';

import { fetchRoster, patientKeys } from '@/features/patients/queries';

/** The roster (TanStack Query); errors stay errors, the screen shows copy for them. */
export function usePatientRoster() {
  return useQuery({ queryKey: patientKeys.roster(), queryFn: fetchRoster, retry: false });
}
