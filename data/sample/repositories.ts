/**
 * Sample repositories: the same interfaces as Supabase, over in-memory rows
 * that go through the same Zod parsers (architecture §2.2). Dev only.
 */
import { type AppointmentRow, parseAppointmentRow } from '@/data/appointments';
import { parseAssessmentRow } from '@/data/assessments';
import { type CalendarEventRow, parseCalendarEvent } from '@/data/calendar';
import { parseWoundRow } from '@/data/checks';
import { parseClinicRow } from '@/data/clinic';
import { type NoteRow, parseNoteRow } from '@/data/notes';
import { parsePatientRow } from '@/data/patients';
import { NO_RECOMMENDATION, parseSnapshotRow } from '@/data/recommendations';
import { currentScenario, emitLiveEvent, onLiveEvent } from '@/data/sample/controller';
import { sampleImages } from '@/data/sample/images';
import {
  SAMPLE_CLINIC,
  SAMPLE_DOCTORS,
  SAMPLE_PASSWORD,
  SAMPLE_RECOMMENDATIONS,
  SAMPLE_SIGNED_IN,
  SAMPLE_USERS,
  sampleAppointments,
  sampleAssessment,
  sampleCalendarEvents,
  sampleLiveAppointment,
  sampleNotes,
  sampleWounds,
  woundRow,
} from '@/data/sample/rows';
import { parseDoctorRow } from '@/data/session';
import type { Repositories } from '@/data/source';
import { DataError } from '@/data/types';

/** The sample answer delay, so the dev server and e2e show loading states. */
export const SAMPLE_LATENCY_MS = 350;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Plays the URL scenario: delay, fail, or never finish (loading). */
async function respond<T>(store: SampleStore, value: () => T, emptyValue: T): Promise<T> {
  const scenario = currentScenario();
  if (scenario === 'loading') return new Promise<T>(() => {});
  await pause(store.latencyMs);
  if (scenario === 'error') throw new DataError('Network');
  return scenario === 'empty' ? emptyValue : value();
}

export interface SampleStore {
  now: Date;
  wounds: ReturnType<typeof sampleWounds>;
  /** Mutable: saving a note writes here (one note per check). */
  notes: NoteRow[];
  /** The signed-in sample doctor (a fake session, architecture §2.2). */
  signedIn: string;
  appointments: AppointmentRow[];
  calendarEvents: CalendarEventRow[];
  liveCount: number;
  /** Delay before each answer: SAMPLE_LATENCY_MS by default; unit tests pass 0. */
  latencyMs: number;
}

export function createSampleStore(
  now: Date = new Date(),
  { latencyMs = SAMPLE_LATENCY_MS }: { latencyMs?: number } = {},
): SampleStore {
  return {
    now,
    latencyMs,
    wounds: sampleWounds(now),
    notes: sampleNotes(now),
    signedIn: SAMPLE_SIGNED_IN,
    appointments: sampleAppointments(now),
    calendarEvents: sampleCalendarEvents(now),
    liveCount: 0,
  };
}

let shared: SampleStore | null = null;
/** One store per browser session, so live events reach the repositories. */
const sharedStore = () => (shared ??= createSampleStore());

export function sampleRepositories(store: SampleStore = sharedStore()): Repositories {
  const doctorIds = new Set(SAMPLE_DOCTORS.map((d) => d.user_id));
  const patients = () => SAMPLE_USERS.filter((u) => !doctorIds.has(u.user_id)).map(parsePatientRow);
  const findPatient = (id: string) => {
    const p = patients().find((x) => x.id === id);
    if (!p) throw new DataError('NotFound');
    return p;
  };
  return {
    patients: {
      list: () => respond(store, patients, []),
      get: async (id) => {
        const p = await respond(store, () => findPatient(id), null);
        if (!p) throw new DataError('NotFound');
        return p;
      },
    },
    checks: {
      listForClinic: () => respond(store, () => store.wounds.map(parseWoundRow), []),
      listForPatient: (id) =>
        respond(store, () => store.wounds.filter((w) => w.user_id === id).map(parseWoundRow), []),
    },
    notes: {
      listForClinic: () => respond(store, () => store.notes.map(parseNoteRow), []),
      listForPatient: (id) =>
        respond(store, () => store.notes.filter((n) => n.patient_id === id).map(parseNoteRow), []),
      save: async ({ patientId, checkId, body }) => {
        await pause(store.latencyMs);
        if (currentScenario() === 'save-error') throw new DataError('Network');
        const at = store.now.toISOString();
        const existing = store.notes.find((n) => String(n.wound_id) === checkId);
        if (existing) {
          Object.assign(existing, {
            body: body.trim(),
            updated_at: at,
            updated_by: store.signedIn,
          });
          return parseNoteRow(existing);
        }
        const row: NoteRow = {
          id: `n-saved-${store.notes.length + 1}`,
          wound_id: checkId,
          patient_id: patientId,
          doctor_id: store.signedIn,
          body: body.trim(),
          created_at: at,
          updated_at: at,
          updated_by: null,
        };
        store.notes.push(row);
        return parseNoteRow(row);
      },
    },
    session: {
      currentDoctor: async () =>
        parseDoctorRow(SAMPLE_DOCTORS.find((d) => d.user_id === store.signedIn)),
      signIn: async (email, password) => {
        await pause(store.latencyMs);
        if (currentScenario() === 'error') throw new DataError('Network');
        const doctorIds = new Set(SAMPLE_DOCTORS.map((d) => d.user_id));
        const user = SAMPLE_USERS.find(
          (u) => doctorIds.has(u.user_id) && u.email?.toLowerCase() === email.trim().toLowerCase(),
        );
        if (!user || password !== SAMPLE_PASSWORD) throw new DataError('InvalidCredentials');
        store.signedIn = user.user_id;
      },
      requestPasswordReset: async () => {
        await pause(store.latencyMs);
        if (currentScenario() === 'error') throw new DataError('Network');
      },
      signOut: async () => {},
      beginPasswordUpdate: async () => {
        await pause(store.latencyMs);
        return currentScenario() !== 'link-expired';
      },
      updatePassword: async () => {
        await pause(store.latencyMs);
        if (currentScenario() === 'error') throw new DataError('Network');
      },
    },
    doctors: { list: async () => SAMPLE_DOCTORS.map(parseDoctorRow) },
    clinic: { get: async () => parseClinicRow(SAMPLE_CLINIC) },
    storage: { imagesFor: async (check) => sampleImages(check) },
    recommendations: {
      latestForCheck: (checkId) =>
        respond(
          store,
          () =>
            parseSnapshotRow(
              SAMPLE_RECOMMENDATIONS[checkId.slice(0, checkId.lastIndexOf('-'))] ?? null,
            ),
          NO_RECOMMENDATION,
        ),
    },
    assessments: {
      forCheck: (checkId) =>
        respond(
          store,
          () => {
            const wound = store.wounds.find((w) => w.id === checkId);
            return parseAssessmentRow(wound ? sampleAssessment(wound) : null);
          },
          null,
        ),
    },
    appointments: {
      listForClinic: () => respond(store, () => store.appointments.map(parseAppointmentRow), []),
    },
    calendar: {
      listClinicEvents: async (from, to) => {
        await pause(store.latencyMs);
        if (currentScenario() === 'calendar-error') throw new DataError('Network');
        if (currentScenario() === 'empty') return []; // an empty clinic has an empty calendar
        const inRange = (e: CalendarEventRow) => {
          const day = e.start.slice(0, 10);
          return day >= from && day <= to;
        };
        return store.calendarEvents.filter(inRange).map(parseCalendarEvent);
      },
    },
    live: { subscribe: onLiveEvent },
    clock: { now: () => store.now },
  };
}

/** "Fire live event": a new check from a sample patient, through the live path. */
export interface SampleLiveCheck {
  patient?: string;
  site?: string;
  maskCm2?: number;
}

/** Adds a live check (default: Lim Mei Ying, Head, 4.0 cm²) and announces it. */
export function fireSampleCheck(
  store: SampleStore = sharedStore(),
  at: Date = new Date(),
  { patient = 'p-lim', site = 'Head', maskCm2 = 4.0 }: SampleLiveCheck = {},
): void {
  store.liveCount += 1;
  const row = woundRow(`live-${store.liveCount}`, patient, site, { daysAgo: 0, maskCm2 }, at);
  store.wounds.push(row);
  emitLiveEvent({ kind: 'check-added', check: parseWoundRow(row) });
}

/**
 * A live appointment change (FR_DAP_04): `new` adds a booking with its
 * calendar event; `cancel` cancels a-3 (tomorrow); `update` moves a-1 to 11:00.
 */
export function fireSampleAppointment(
  store: SampleStore = sharedStore(),
  kind: 'new' | 'cancel' | 'update' = 'new',
): void {
  if (kind !== 'new') {
    const row = store.appointments.find((a) => a.id === (kind === 'cancel' ? 'a-3' : 'a-1'));
    if (!row) return;
    if (kind === 'cancel') row.status = 'cancelled';
    else row.time = '11:00:00';
    emitLiveEvent({
      kind: 'appointment-changed',
      appointmentId: String(row.id),
      patientId: row.user_id,
      change: 'updated',
    });
    return;
  }
  store.liveCount += 1;
  const row = sampleLiveAppointment(store.now, store.liveCount);
  store.appointments.push(row);
  store.calendarEvents.push({
    eventId: row.google_event_id!,
    start: `${row.date}T${row.time}+08:00`,
    title: 'Clinic appointment',
    status: 'confirmed',
    appointmentId: String(row.id),
  });
  emitLiveEvent({
    kind: 'appointment-changed',
    appointmentId: String(row.id),
    patientId: row.user_id,
    change: 'inserted',
  });
}
