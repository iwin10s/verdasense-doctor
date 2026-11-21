/** Query keys and query functions for the Patients feature (architecture §2.9). */
import { repositories } from '@/data/source';
import { buildRoster } from '@/features/patients/roster';
import { patientKeys } from '@/lib/queryKeys';

export { patientKeys };

export async function fetchRoster() {
  const repos = await repositories();
  const [patients, checks, notes] = await Promise.all([
    repos.patients.list(),
    repos.checks.listForClinic(),
    repos.notes.listForClinic(),
  ]);
  return buildRoster(patients, checks, notes);
}
