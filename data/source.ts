/**
 * The one place that picks the repositories (architecture §2.2):
 * DATA_SOURCE=sample → data/sample (dev only; a production build with it
 * fails in next.config.ts); DATA_SOURCE=supabase → data/supabase; unset →
 * not connected (every call fails clearly). Each module is only imported
 * behind its switch, so it's dropped from other builds.
 */
import type { AppointmentsRepository } from '@/data/appointments';
import type { AssessmentsRepository } from '@/data/assessments';
import type { CalendarRepository } from '@/data/calendar';
import type { ChecksRepository } from '@/data/checks';
import type { ClinicRepository } from '@/data/clinic';
import { type Clock, systemClock } from '@/data/clock';
import type { NotesRepository } from '@/data/notes';
import type { PatientsRepository } from '@/data/patients';
import type { LiveFeed } from '@/data/realtime';
import type { RecommendationsRepository } from '@/data/recommendations';
import type { DoctorsRepository, SessionRepository } from '@/data/session';
import type { StorageRepository } from '@/data/storage';
import { DataError } from '@/data/types';

export interface Repositories {
  patients: PatientsRepository;
  checks: ChecksRepository;
  notes: NotesRepository;
  session: SessionRepository;
  doctors: DoctorsRepository;
  clinic: ClinicRepository;
  storage: StorageRepository;
  recommendations: RecommendationsRepository;
  assessments: AssessmentsRepository;
  appointments: AppointmentsRepository;
  calendar: CalendarRepository;
  live: LiveFeed;
  clock: Clock;
}

let cached: Promise<Repositories> | null = null;

export function repositories(): Promise<Repositories> {
  // Written out (not a helper call) so the bundler can fold the inlined
  // DATA_SOURCE and drop the sample import from other builds.
  cached ??=
    process.env.DATA_SOURCE === 'sample'
      ? import('@/data/sample/repositories').then((m) => m.sampleRepositories())
      : process.env.DATA_SOURCE === 'supabase'
        ? import('@/data/supabase/repositories').then((m) =>
            m.supabaseRepositories(m.browserClient(), {
              siteUrl:
                process.env.NEXT_PUBLIC_SITE_URL ||
                (typeof window === 'undefined' ? undefined : window.location.origin),
            }),
          )
        : Promise.resolve(notConnected());
  return cached;
}

/** No DATA_SOURCE: every call fails clearly. */
function notConnected(): Repositories {
  const fail = async (): Promise<never> => {
    throw new DataError(
      'Unexpected',
      'No data source. Run with DATA_SOURCE=sample or DATA_SOURCE=supabase.',
    );
  };
  return {
    patients: { list: fail, get: fail },
    checks: { listForClinic: fail, listForPatient: fail },
    notes: { listForClinic: fail, listForPatient: fail, save: fail },
    doctors: { list: fail },
    clinic: { get: fail },
    storage: { imagesFor: fail },
    recommendations: { latestForCheck: fail },
    assessments: { forCheck: fail },
    appointments: { listForClinic: fail },
    calendar: { listClinicEvents: fail },
    clock: systemClock,
    session: {
      currentDoctor: fail,
      signIn: fail,
      requestPasswordReset: fail,
      signOut: fail,
      beginPasswordUpdate: fail,
      updatePassword: fail,
    },
    live: { subscribe: () => () => {} },
  };
}
