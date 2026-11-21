/** The clinic's details (`clinic_settings`), shown in the patient profile. */
import { z } from 'zod';

export const clinicRowSchema = z.object({
  name: z.string().nullish(),
  address: z.string().nullish(),
});
export type ClinicRow = z.input<typeof clinicRowSchema>;

export interface Clinic {
  name: string | null;
  address: string | null;
}

export function parseClinicRow(row: unknown): Clinic {
  const r = clinicRowSchema.parse(row);
  const text = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);
  return { name: text(r.name), address: text(r.address) };
}

export interface ClinicRepository {
  get(): Promise<Clinic>;
}
