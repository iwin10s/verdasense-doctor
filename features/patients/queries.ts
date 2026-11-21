/** Query keys and query functions for the Patients feature (architecture §2.9). */
import { repositories } from '@/data/source';
import { buildRoster } from '@/features/patients/roster';

export const patientKeys = {
  all: ['patients'] as const,
  roster: () => [...patientKeys.all, 'roster'] as const,
};

export async function fetchRoster() {
  const repos = await repositories();
  const [patients, checks, notes] = await Promise.all([
    repos.patients.list(),
    repos.checks.listForClinic(),
    repos.notes.listForClinic(),
  ]);
  return buildRoster(patients, checks, notes);
}
