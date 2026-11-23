import { parseAppointmentRow } from '@/data/appointments';
import { parseCalendarEvent } from '@/data/calendar';
import { parsePatientRow } from '@/data/patients';
import { SAMPLE_USERS, sampleAppointments, sampleCalendarEvents } from '@/data/sample/rows';
import {
  calendarRange,
  dayGroups,
  dayLabel,
  entryWhen,
  mergeEntries,
  mytDay,
  splitEntries,
} from '@/features/appointments/model';
import { NOW } from '@/tests/fixtures/scenarios';

const NB = ' ';
const appointments = sampleAppointments(NOW).map(parseAppointmentRow);
const patients = SAMPLE_USERS.map(parsePatientRow);
const events = sampleCalendarEvents(NOW).map(parseCalendarEvent);

describe('appointments model (A1–A6)', () => {
  it('stored times are Malaysia time: 10:00 MYT = 02:00 UTC', () => {
    const a1 = appointments.find((a) => a.id === 'a-1')!;
    expect(a1.start.toISOString()).toBe('2026-11-20T02:00:00.000Z');
  });
  it('A3 + decision 39: confirmed and cancelled as stored; any other value is "unknown", never guessed', () => {
    const status = (id: string) => appointments.find((a) => a.id === id)!.status;
    expect([status('a-6'), status('a-7'), status('a-8'), status('a-9')]).toEqual([
      'confirmed',
      'cancelled',
      'confirmed',
      'unknown',
    ]);
    const row = (value: string) =>
      parseAppointmentRow({
        id: 'x',
        user_id: 'p',
        date: '2026-11-20',
        time: '09:00:00',
        status: value,
      }).status;
    expect([row('completed'), row('booked'), row('')]).toEqual(['unknown', 'unknown', 'unknown']);
  });
  it('A4 calendar-only event added; A5 missing event flagged; others not flagged', () => {
    const entries = mergeEntries(appointments, patients, events);
    const cal = entries.filter((e) => e.kind === 'calendar');
    expect(cal.map((e) => [e.name, e.status, e.patientId])).toEqual([
      ['Department clinical review', 'calendar', null],
    ]);
    expect(entries.filter((e) => e.notInCalendar).map((e) => e.id)).toEqual(['a-5']);
    expect(entries.find((e) => e.id === 'a-2')).toMatchObject({
      name: 'Daniel Tan',
      type: 'video',
      meetLink: 'https://meet.google.com/demo-a-2',
    });
  });
  it('a cancelled row with a cancelled event is not flagged', () => {
    const entries = mergeEntries(appointments, patients, events);
    expect(entries.find((e) => e.id === 'a-7')!.notInCalendar).toBe(false);
  });
  it('A6 calendar failed (null): no calendar entries, nothing flagged', () => {
    const entries = mergeEntries(appointments, patients, null);
    expect(entries.every((e) => e.kind === 'appointment' && !e.notInCalendar)).toBe(true);
  });
  it('Upcoming = today (MYT) and later, soonest first; Past = earlier, latest first (FR_DAP_03)', () => {
    const { upcoming, past } = splitEntries(mergeEntries(appointments, patients, events), NOW);
    expect(upcoming.map((e) => e.id)).toEqual(['a-1', 'a-2', 'cal-ev-staff', 'a-3', 'a-4', 'a-5']);
    expect(past.map((e) => e.id)).toEqual(['a-6', 'a-7', 'a-8', 'a-9']);
  });
  it('day groups: Today / Tomorrow / weekday, Yesterday', () => {
    const { upcoming } = splitEntries(mergeEntries(appointments, patients, events), NOW);
    expect(dayGroups(upcoming, NOW).map((g) => [g.label, g.rows.length])).toEqual([
      [`Today, 20${NB}Nov`, 2],
      [`Tomorrow, 21${NB}Nov`, 2],
      [`Mon, 23${NB}Nov`, 2],
    ]);
    expect(dayLabel(new Date('2026-11-19T02:00:00Z'), NOW)).toBe(`Yesterday, 19${NB}Nov`);
  });
  it('a 23:30 UTC instant is already the next Malaysia day', () => {
    expect(mytDay(new Date('2026-11-20T16:30:00Z'))).toBe('2026-11-21');
  });
  it('detail line: weekday, date, time and the one-hour slot', () => {
    const { upcoming } = splitEntries(mergeEntries(appointments, patients, events), NOW);
    expect(entryWhen(upcoming[0]!)).toBe(`Fri,${NB}20${NB}Nov${NB}2026 · 10:00${NB}AM (1h)`);
  });
  it('a cancelled appointment is never in Upcoming; once its day passes it is in Past (decision 41)', () => {
    const cancelled = appointments.map((a) =>
      a.id === 'a-3' ? { ...a, status: 'cancelled' as const } : a,
    );
    const { upcoming, past } = splitEntries(mergeEntries(cancelled, patients, events), NOW);
    expect(upcoming.map((e) => e.id)).not.toContain('a-3');
    expect(past.map((e) => e.id)).not.toContain('a-3');
    const later = new Date(NOW.getTime() + 7 * 24 * 3600_000);
    const after = splitEntries(mergeEntries(cancelled, patients, events), later);
    expect(after.past.find((e) => e.id === 'a-3')?.status).toBe('cancelled');
  });
  it('calendar window is 90 days', () => {
    const { from, to } = calendarRange(NOW);
    expect([from, to]).toEqual(['2026-10-21', '2027-01-18']);
    expect((Date.parse(to) - Date.parse(from)) / 86_400_000 + 1).toBe(90);
  });
});
