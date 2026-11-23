/** The signed-in doctor (`public.doctors`, plan §4.1). */
import { z } from 'zod';

import type { Doctor } from '@/data/types';

export const doctorRowSchema = z.object({
  user_id: z.string(),
  display_name: z.string().nullish(),
  specialty: z.string().nullish(),
  photo_url: z.string().nullish(),
});
export type DoctorRow = z.input<typeof doctorRowSchema>;

export function parseDoctorRow(row: unknown): Doctor {
  const r = doctorRowSchema.parse(row);
  const text = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);
  return {
    id: r.user_id,
    displayName: text(r.display_name),
    specialty: text(r.specialty),
    photoUrl: text(r.photo_url),
  };
}

export interface SessionRepository {
  currentDoctor(): Promise<Doctor>;
  /** FR_DAU_01. Wrong password or unknown email → DataError('InvalidCredentials'). */
  signIn(email: string, password: string): Promise<void>;
  /**
   * FR_DAU_04: emails a reset link. Resolves for any well-formed address, so
   * the page never reveals which emails belong to a doctor.
   */
  requestPasswordReset(email: string): Promise<void>;
  signOut(): Promise<void>;
  /**
   * The reset email's link (`/update-password?code=…`): exchanges the code
   * for a recovery session. True when a password can now be set; false for
   * an expired or used link.
   */
  beginPasswordUpdate(code: string | null): Promise<boolean>;
  /** Sets the signed-in account's new password (after beginPasswordUpdate). */
  updatePassword(password: string): Promise<void>;
}

export interface DoctorsRepository {
  /** Every doctor in the clinic (note authors and editors). */
  list(): Promise<Doctor[]>;
}
