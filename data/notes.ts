/** Doctor notes (`public.doctor_notes`, plan §4.4): one note per check. */
import { z } from 'zod';

import type { DoctorNote } from '@/data/types';

export const noteRowSchema = z.object({
  id: z.string(),
  wound_id: z.union([z.string(), z.number()]),
  patient_id: z.string(),
  doctor_id: z.string(),
  body: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  updated_by: z.string().nullish(),
});
export type NoteRow = z.input<typeof noteRowSchema>;

export function parseNoteRow(row: unknown): DoctorNote {
  const r = noteRowSchema.parse(row);
  return {
    id: r.id,
    checkId: String(r.wound_id),
    patientId: r.patient_id,
    doctorId: r.doctor_id,
    body: r.body,
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
    updatedBy: r.updated_by ?? null,
  };
}

/** `doctor_notes.body`: 1–2000 characters after trimming (plan §4.4). */
export const NOTE_MAX_LENGTH = 2000;

export interface SaveNoteInput {
  patientId: string;
  checkId: string;
  body: string;
}

export interface NotesRepository {
  listForClinic(): Promise<DoctorNote[]>;
  listForPatient(patientId: string): Promise<DoctorNote[]>;
  /**
   * One note per check: inserts the signed-in doctor's note, or updates the
   * body of the check's existing note (the database stamps who and when).
   */
  save(input: SaveNoteInput): Promise<DoctorNote>;
}
