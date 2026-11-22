/**
 * Clinic appointments (`public.appointments`, booked in the patient app by
 * `book-slot`; plan §6 A). Slots are whole hours 9:00–16:00, stored as a
 * Malaysia-time `date` + `time` ('2026-11-23', '14:00:00'). The website only
 * reads them (decision 7). Status shown is the stored one: 'confirmed' or
 * 'cancelled' (the only values the app writes: book-slot, cancel-slot, the
 * patient's RLS update). Any other value is 'unknown', shown as a neutral
 * "Status unknown" chip, never a guessed status (plan §3 decision 39).
 */
import { z } from 'zod';

export const appointmentRowSchema = z.object({
  id: z.union([z.string(), z.number()]),
  user_id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  status: z.string(),
  appointment_type: z.string().nullish(),
  meet_link: z.string().nullish(),
  google_event_id: z.string().nullish(),
});
export type AppointmentRow = z.input<typeof appointmentRowSchema>;

export interface Appointment {
  id: string;
  patientId: string;
  start: Date;
  status: 'confirmed' | 'cancelled' | 'unknown';
  type: 'in_clinic' | 'video';
  meetLink: string | null;
  googleEventId: string | null;
}

/** "2026-11-23" + "14:00:00" in Asia/Kuala_Lumpur (UTC+8, no DST). */
export const mytInstant = (date: string, time: string): Date =>
  new Date(`${date}T${time.length === 5 ? `${time}:00` : time}+08:00`);

export function parseAppointmentRow(row: unknown): Appointment {
  const r = appointmentRowSchema.parse(row);
  const text = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);
  return {
    id: String(r.id),
    patientId: r.user_id,
    start: mytInstant(r.date, r.time),
    status: r.status === 'confirmed' || r.status === 'cancelled' ? r.status : 'unknown',
    type: r.appointment_type === 'video' ? 'video' : 'in_clinic',
    meetLink: text(r.meet_link),
    googleEventId: text(r.google_event_id),
  };
}

export interface AppointmentsRepository {
  /** Every clinic appointment (doctors read all rows, plan §4). */
  listForClinic(): Promise<Appointment[]>;
}
