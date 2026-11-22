/**
 * The clinic's Google Calendar, read through the `list-clinic-events` edge
 * function (plan §6 B, read-only). Its failure is shown as an error state
 * only (decision 12); there is no "synced" indicator.
 */
import { z } from 'zod';

export const calendarEventSchema = z.object({
  eventId: z.string(),
  start: z.string(),
  end: z.string().nullish(),
  title: z.string().nullish(),
  status: z.string().nullish(),
  meetLink: z.string().nullish(),
  appointmentId: z.union([z.string(), z.number()]).nullish(),
});
export type CalendarEventRow = z.input<typeof calendarEventSchema>;

export interface CalendarEvent {
  eventId: string;
  start: Date;
  end: Date | null;
  title: string | null;
  cancelled: boolean;
  meetLink: string | null;
  appointmentId: string | null;
}

export function parseCalendarEvent(row: unknown): CalendarEvent {
  const r = calendarEventSchema.parse(row);
  const text = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);
  return {
    eventId: r.eventId,
    start: new Date(r.start),
    end: r.end ? new Date(r.end) : null,
    title: text(r.title),
    cancelled: r.status === 'cancelled',
    meetLink: text(r.meetLink),
    appointmentId:
      r.appointmentId === null || r.appointmentId === undefined ? null : String(r.appointmentId),
  };
}

export interface CalendarRepository {
  /** Events between two Malaysia dates ('2026-11-01'), at most 90 days. */
  listClinicEvents(from: string, to: string): Promise<CalendarEvent[]>;
}
