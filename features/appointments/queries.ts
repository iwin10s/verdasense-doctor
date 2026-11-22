/** Query keys and functions for Appointments (architecture §2.9). */
import { repositories } from '@/data/source';

export const appointmentKeys = {
  all: ['appointments'] as const,
  list: () => [...appointmentKeys.all, 'list'] as const,
  calendar: (from: string, to: string) => [...appointmentKeys.all, 'calendar', from, to] as const,
};

/** The table part: rows, patients (names, phones) and `now` (FR_DAP_01–03). */
export async function fetchAppointments() {
  const repos = await repositories();
  const [appointments, patients] = await Promise.all([
    repos.appointments.listForClinic(),
    repos.patients.list(),
  ]);
  return { appointments, patients, now: repos.clock.now() };
}

/** The calendar part, separate so its failure never hides the table (FR_DAP_05). */
export async function fetchCalendar(from: string, to: string) {
  const repos = await repositories();
  return repos.calendar.listClinicEvents(from, to);
}
