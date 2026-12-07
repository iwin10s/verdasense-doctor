/** Query keys and functions for patient detail (architecture §2.9). */
import type { SaveNoteInput } from '@/data/notes';
import { repositories } from '@/data/source';
import type { Check } from '@/data/types';

export const detailKeys = {
  all: (patientId: string) => ['patient', patientId] as const,
  bundle: (patientId: string) => [...detailKeys.all(patientId), 'bundle'] as const,
  images: (patientId: string, checkIds: readonly string[]) =>
    [...detailKeys.all(patientId), 'images', ...checkIds] as const,
  recommendation: (patientId: string, checkId: string) =>
    [...detailKeys.all(patientId), 'recommendation', checkId] as const,
  /** Under `all`: a live new check refetches it (no realtime on time_assessments in v1). */
  assessment: (patientId: string, checkId: string) =>
    [...detailKeys.all(patientId), 'assessment', checkId] as const,
};

export async function fetchAssessment(checkId: string) {
  const repos = await repositories();
  return repos.assessments.forCheck(checkId);
}

export async function fetchRecommendation(checkId: string) {
  const repos = await repositories();
  return repos.recommendations.latestForCheck(checkId);
}

export async function saveNote(input: SaveNoteInput) {
  const repos = await repositories();
  return repos.notes.save(input);
}

/** Everything the patient's screens read, in one round trip. */
export async function fetchPatientBundle(patientId: string) {
  const repos = await repositories();
  const [patient, checks, notes, doctors, clinic, me] = await Promise.all([
    repos.patients.get(patientId),
    repos.checks.listForPatient(patientId),
    repos.notes.listForPatient(patientId),
    repos.doctors.list(),
    repos.clinic.get(),
    repos.session.currentDoctor(),
  ]);
  return { patient, checks, notes, doctors, clinic, me, now: repos.clock.now() };
}

export async function fetchCheckImages(checks: readonly Check[]) {
  const repos = await repositories();
  const entries = await Promise.all(
    checks.map(async (c) => [c.id, await repos.storage.imagesFor(c)] as const),
  );
  return Object.fromEntries(entries);
}
