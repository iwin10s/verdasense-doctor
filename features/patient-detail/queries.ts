/** Query keys and functions for patient detail (architecture §2.9). */
import { repositories } from '@/data/source';
import type { Check } from '@/data/types';

export const detailKeys = {
  all: (patientId: string) => ['patient', patientId] as const,
  bundle: (patientId: string) => [...detailKeys.all(patientId), 'bundle'] as const,
  images: (patientId: string, checkIds: readonly string[]) =>
    [...detailKeys.all(patientId), 'images', ...checkIds] as const,
};

/** Everything the patient's screens read, in one round trip. */
export async function fetchPatientBundle(patientId: string) {
  const repos = await repositories();
  const [patient, checks, notes, doctors, clinic] = await Promise.all([
    repos.patients.get(patientId),
    repos.checks.listForPatient(patientId),
    repos.notes.listForPatient(patientId),
    repos.doctors.list(),
    repos.clinic.get(),
  ]);
  return { patient, checks, notes, doctors, clinic, now: repos.clock.now() };
}

export async function fetchCheckImages(checks: readonly Check[]) {
  const repos = await repositories();
  const entries = await Promise.all(
    checks.map(async (c) => [c.id, await repos.storage.imagesFor(c)] as const),
  );
  return Object.fromEntries(entries);
}
