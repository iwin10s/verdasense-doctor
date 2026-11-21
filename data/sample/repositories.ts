/**
 * Sample repositories: the same interfaces as Supabase, over in-memory rows
 * that go through the same Zod parsers (architecture §2.2). Dev only.
 */
import { parseWoundRow } from '@/data/checks';
import { parseNoteRow } from '@/data/notes';
import { parsePatientRow } from '@/data/patients';
import { currentScenario, emitLiveEvent, onLiveEvent } from '@/data/sample/controller';
import {
  SAMPLE_DOCTORS,
  SAMPLE_SIGNED_IN,
  SAMPLE_USERS,
  sampleNotes,
  sampleWounds,
  woundRow,
} from '@/data/sample/rows';
import { parseDoctorRow } from '@/data/session';
import type { Repositories } from '@/data/source';
import { DataError } from '@/data/types';

const LATENCY_MS = 350;

/** Plays the URL scenario: delay, fail, or never finish (loading). */
async function respond<T>(value: () => T, emptyValue: T): Promise<T> {
  const scenario = currentScenario();
  if (scenario === 'loading') return new Promise<T>(() => {});
  await new Promise((r) => setTimeout(r, LATENCY_MS));
  if (scenario === 'error') throw new DataError('Network');
  return scenario === 'empty' ? emptyValue : value();
}

export interface SampleStore {
  now: Date;
  wounds: ReturnType<typeof sampleWounds>;
  liveCount: number;
}

export function createSampleStore(now: Date = new Date()): SampleStore {
  return { now, wounds: sampleWounds(now), liveCount: 0 };
}

let shared: SampleStore | null = null;
/** One store per browser session, so live events reach the repositories. */
const sharedStore = () => (shared ??= createSampleStore());

export function sampleRepositories(store: SampleStore = sharedStore()): Repositories {
  const doctorIds = new Set(SAMPLE_DOCTORS.map((d) => d.user_id));
  return {
    patients: {
      list: () =>
        respond(
          () => SAMPLE_USERS.filter((u) => !doctorIds.has(u.user_id)).map(parsePatientRow),
          [],
        ),
    },
    checks: { listForClinic: () => respond(() => store.wounds.map(parseWoundRow), []) },
    notes: { listForClinic: () => respond(() => sampleNotes(store.now).map(parseNoteRow), []) },
    session: {
      currentDoctor: async () =>
        parseDoctorRow(SAMPLE_DOCTORS.find((d) => d.user_id === SAMPLE_SIGNED_IN)),
      signOut: async () => {},
    },
    live: { subscribe: onLiveEvent },
  };
}

/** "Fire live event": a new check from a sample patient, through the live path. */
export function fireSampleCheck(store: SampleStore = sharedStore(), at: Date = new Date()): void {
  store.liveCount += 1;
  const row = woundRow(
    `live-${store.liveCount}`,
    'p-lim',
    'Head',
    { daysAgo: 0, maskCm2: 4.0 },
    at,
  );
  store.wounds.push(row);
  emitLiveEvent({ kind: 'check-added', check: parseWoundRow(row) });
}
