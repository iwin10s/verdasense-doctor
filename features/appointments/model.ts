/**
 * Appointments as plain values (pure, unit-tested; plan §6 "Merging on the
 * website"). Table rows come first (patient, type, stored status); calendar
 * events that match no row are added as "Added in Google Calendar" entries;
 * a confirmed row whose event is missing or cancelled is flagged "Not found
 * in Google Calendar". Without calendar data (the call failed) nothing is
 * flagged or added. Upcoming / Past split by the Malaysia day of `now`.
 */
import type { Appointment } from '@/data/appointments';
import type { CalendarEvent } from '@/data/calendar';
import type { Patient } from '@/data/types';
import {
  formatDate,
  formatDayMonth,
  formatTime,
  formatWeekdayDate,
  formatWeekdayShort,
  initialsOf,
} from '@/lib/format';

export type EntryStatus = 'confirmed' | 'cancelled' | 'unknown' | 'calendar';

export interface AppointmentEntry {
  id: string;
  kind: 'appointment' | 'calendar';
  patientId: string | null;
  /** Patient name, or the calendar event's title. */
  name: string;
  initials: string | null;
  photoUrl: string | null;
  phone: string | null;
  start: Date;
  status: EntryStatus;
  type: 'in_clinic' | 'video' | null;
  meetLink: string | null;
  notInCalendar: boolean;
}

export const UNNAMED_PATIENT = 'Unnamed patient';
export const UNTITLED_EVENT = 'Calendar event';

export function mergeEntries(
  appointments: readonly Appointment[],
  patients: readonly Patient[],
  events: readonly CalendarEvent[] | null,
): AppointmentEntry[] {
  const byId = new Map(patients.map((p) => [p.id, p]));
  const rowEventIds = new Set(appointments.map((a) => a.googleEventId).filter(Boolean));
  const live = (eventId: string | null) =>
    !!eventId && !!events?.some((e) => e.eventId === eventId && !e.cancelled);
  const rows: AppointmentEntry[] = appointments.map((a) => {
    const p = byId.get(a.patientId);
    return {
      id: a.id,
      kind: 'appointment',
      patientId: a.patientId,
      name: p?.name ?? UNNAMED_PATIENT,
      initials: initialsOf(p?.name),
      photoUrl: p?.photoUrl ?? null,
      phone: p?.phone ?? null,
      start: a.start,
      status: a.status,
      type: a.type,
      meetLink: a.meetLink,
      notInCalendar: events !== null && a.status === 'confirmed' && !live(a.googleEventId),
    };
  });
  const extra: AppointmentEntry[] = (events ?? [])
    .filter((e) => !e.cancelled && !rowEventIds.has(e.eventId))
    .map((e) => ({
      id: `cal-${e.eventId}`,
      kind: 'calendar',
      patientId: null,
      name: e.title ?? UNTITLED_EVENT,
      initials: null,
      photoUrl: null,
      phone: null,
      start: e.start,
      status: 'calendar',
      type: null,
      meetLink: e.meetLink,
      notInCalendar: false,
    }));
  return [...rows, ...extra];
}

/** The Malaysia calendar day of an instant ('2026-11-23'). */
export const mytDay = (value: Date): string =>
  new Date(value.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);

const DAY_MS = 24 * 60 * 60 * 1000;
const shiftDay = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * Upcoming: today (Malaysia) and later, soonest first, never cancelled.
 * Past: earlier days, latest first (decisions 38, 41).
 */
export function splitEntries(entries: readonly AppointmentEntry[], now: Date) {
  const today = mytDay(now);
  // Upcoming shows only what will happen: a cancelled appointment is
  // hidden until its day has passed, then it shows in Past with its
  // "Cancelled" chip (plan §3 decision 41, owner 23 Nov 2026).
  const upcoming = entries
    .filter((e) => mytDay(e.start) >= today && e.status !== 'cancelled')
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const past = entries
    .filter((e) => mytDay(e.start) < today)
    .sort((a, b) => b.start.getTime() - a.start.getTime());
  return { upcoming, past };
}

/** "Today, 20 Oct", "Tomorrow, 21 Oct", "Yesterday, 19 Oct", else "Thu, 23 Oct". */
export function dayLabel(value: Date, now: Date): string {
  const day = mytDay(value);
  const today = mytDay(now);
  const named =
    day === today
      ? 'Today'
      : day === shiftDay(today, 1)
        ? 'Tomorrow'
        : day === shiftDay(today, -1)
          ? 'Yesterday'
          : formatWeekdayShort(value);
  return `${named}, ${formatDayMonth(value)}`;
}

export function dayGroups(entries: readonly AppointmentEntry[], now: Date) {
  const groups: { label: string; rows: AppointmentEntry[] }[] = [];
  for (const e of entries) {
    const label = dayLabel(e.start, now);
    const last = groups.at(-1);
    if (last?.label === label) last.rows.push(e);
    else groups.push({ label, rows: [e] });
  }
  return groups;
}

/** The calendar window: 30 days back, 59 ahead (90 days, plan §6 B). */
export const calendarRange = (now: Date) => {
  const today = mytDay(now);
  return { from: shiftDay(today, -30), to: shiftDay(today, 59) };
};

export const entryDate = (e: AppointmentEntry) => formatDate(e.start);
export const entryTime = (e: AppointmentEntry) => formatTime(e.start);
/** "Thu, 23 Oct 2026 · 2:00 PM (1h)": every slot is one hour. */
export const entryWhen = (e: AppointmentEntry) =>
  `${formatWeekdayDate(e.start)} · ${formatTime(e.start)} (1h)`;
