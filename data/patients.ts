/**
 * Patients (`public.users` rows, doctors excluded: plan §4.2). The row shape
 * follows the patient app's user repository; parsed with Zod at the boundary.
 */
import { z } from 'zod';

import type { Patient } from '@/data/types';

export const userRowSchema = z.object({
  user_id: z.string(),
  name: z.string().nullish(),
  email: z.string().nullish(),
  phone_number: z.string().nullish(),
  date_of_birth: z.string().nullish(),
  clinic_location: z.string().nullish(),
  profile_image_url: z.string().nullish(),
  created_at: z.string().nullish(),
});
export type UserRow = z.input<typeof userRowSchema>;

const text = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);
const date = (v: string | null | undefined) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

export function parsePatientRow(row: unknown): Patient {
  const r = userRowSchema.parse(row);
  return {
    id: r.user_id,
    name: text(r.name),
    email: text(r.email),
    phone: text(r.phone_number),
    dateOfBirth: date(r.date_of_birth),
    clinicLocation: text(r.clinic_location),
    photoUrl: text(r.profile_image_url),
    joinedAt: date(r.created_at),
  };
}

export interface PatientsRepository {
  /** Every patient in the clinic; accounts in `doctors` are never listed. */
  list(): Promise<Patient[]>;
  /** One patient; DataError('NotFound') when missing or a doctor. */
  get(id: string): Promise<Patient>;
}
