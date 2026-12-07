/**
 * Sample rows, shaped exactly like the database (users, doctors, wounds,
 * doctor_notes), relative to `now`. The wounds are the architecture §13
 * scenarios S1–S8 (scale 40 px/cm, box = 1.3 × mask, one box 100 px wide).
 * Neutral demo data: no real clinics, emails or phone numbers.
 * Dev only: imported behind DATA_SOURCE=sample (data/source.ts).
 */
import type { AppointmentRow } from '@/data/appointments';
import type { AssessmentRow } from '@/data/assessments';
import type { CalendarEventRow } from '@/data/calendar';
import type { WoundRow } from '@/data/checks';
import type { NoteRow } from '@/data/notes';
import type { UserRow } from '@/data/patients';
import type { SnapshotRow } from '@/data/recommendations';
import type { DoctorRow } from '@/data/session';

const PPC = 40;
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

interface CheckSpec {
  daysAgo: number;
  /** Mask (AI outline) area; omitted for box-only checks. */
  maskCm2?: number;
  /** Box area; defaults to 1.3 × the mask. */
  boxCm2?: number;
  /** null = no scale set for this check. */
  pixelsPerCm?: number | null;
  /** Shift within the day (e.g. two sites checked the same day). */
  hoursEarlier?: number;
  /**
   * Checks after this one in its scenario (0 = latest). Older checks have
   * less granulation, so the Progress tab shows tissue changing over time:
   * latest 65/25/10, then −6 / +4 / +2 points per earlier check (five back:
   * 35/45/20, as in Stitch "Patient Detail - Progress Tab"). Areas unaffected.
   */
  checksAfter?: number;
}

/**
 * Each patient's whole timeline sits this many days before now, so the roster
 * shows varied last-check dates. Every check of a patient (and their notes)
 * moves together, so intervals, areas, deltas and trends stay the §13 values.
 */
export const PATIENT_SHIFT_DAYS: Record<string, number> = {
  'p-aisyah': 1,
  'p-daniel': 3,
  'p-priya': 6,
  'p-grace': 10,
  'p-lim': 0,
  'p-farid': 15,
  'p-kumar': 22,
  'p-nadia': 31,
};
const shiftOf = (patient: string) => PATIENT_SHIFT_DAYS[patient] ?? 0;

const mask = (rows: [number, number][]): CheckSpec[] =>
  rows.map(([daysAgo, maskCm2]) => ({ daysAgo, maskCm2 }));

// The patient, the wound site and the §13 scenario on it.
const PATIENT_SITES: { patient: string; site: string; scenario: string; checks: CheckSpec[] }[] = [
  {
    patient: 'p-aisyah',
    site: 'Left leg',
    scenario: 'S1',
    checks: mask([
      [35, 25.2],
      [28, 23.8],
      [21, 22.1],
      [14, 20.5],
      [7, 18.4],
      [0, 16.8],
    ]),
  },
  {
    patient: 'p-aisyah',
    site: 'Default Wound',
    scenario: 'S5',
    checks: mask([
      [7, 6.4],
      [0, 6.0],
    ]).map((c) => ({ ...c, hoursEarlier: 2 })),
  },
  {
    patient: 'p-daniel',
    site: 'Right heel',
    scenario: 'S2',
    checks: mask([
      [21, 9.0],
      [14, 9.4],
      [7, 10.1],
      [0, 11.2],
    ]),
  },
  {
    patient: 'p-priya',
    site: 'Abdomen',
    scenario: 'S3a',
    checks: mask([
      [21, 14.7],
      [14, 14.5],
      [7, 14.4],
      [0, 14.2],
    ]),
  },
  {
    patient: 'p-grace',
    site: 'Left forearm',
    scenario: 'S3b',
    checks: mask([
      [30, 14.7],
      [12, 13.0],
      [0, 14.9],
    ]),
  },
  { patient: 'p-lim', site: 'Head', scenario: 'S4', checks: mask([[0, 4.2]]) },
  {
    patient: 'p-farid',
    site: 'Sacrum',
    scenario: 'S6',
    checks: [
      { daysAgo: 42, boxCm2: 40.0 },
      { daysAgo: 35, boxCm2: 38.0 },
      ...mask([
        [21, 30.0],
        [14, 28.5],
        [7, 27.0],
        [0, 25.5],
      ]),
    ],
  },
  {
    patient: 'p-kumar',
    site: 'Right foot',
    scenario: 'S7',
    checks: [
      ...mask([
        [21, 6.2],
        [14, 6.0],
      ]),
      { daysAgo: 0, maskCm2: 5.5, pixelsPerCm: null },
    ],
  },
  {
    patient: 'p-nadia',
    site: 'Lower back',
    scenario: 'S8',
    checks: [
      ...mask([
        [21, 11.5],
        [14, 11.0],
      ]),
      { daysAgo: 0, boxCm2: 13.0 },
    ],
  },
];

export const SAMPLE_USERS: UserRow[] = [
  {
    user_id: 'p-aisyah',
    name: 'Aisyah Rahman',
    email: 'aisyah@example.test',
    phone_number: null,
    date_of_birth: '1981-03-14',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-09-01T02:00:00Z',
  },
  {
    user_id: 'p-daniel',
    name: 'Daniel Tan',
    email: 'daniel@example.test',
    phone_number: null,
    date_of_birth: '1975-07-02',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-09-20T02:00:00Z',
  },
  {
    user_id: 'p-priya',
    name: 'Priya Nair',
    email: 'priya@example.test',
    phone_number: null,
    date_of_birth: '1990-11-23',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-10-02T02:00:00Z',
  },
  {
    user_id: 'p-grace',
    name: 'Grace Wong',
    email: 'grace@example.test',
    phone_number: null,
    date_of_birth: '1968-01-30',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-09-10T02:00:00Z',
  },
  {
    user_id: 'p-lim',
    name: 'Lim Mei Ying',
    email: 'meiying@example.test',
    phone_number: null,
    date_of_birth: '2001-05-09',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-11-01T02:00:00Z',
  },
  {
    user_id: 'p-farid',
    name: 'Farid Hassan',
    email: 'farid@example.test',
    phone_number: null,
    date_of_birth: '1959-09-17',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-08-25T02:00:00Z',
  },
  {
    user_id: 'p-kumar',
    name: 'Kumar Selvam',
    email: 'kumar@example.test',
    phone_number: null,
    date_of_birth: '1972-12-04',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-10-05T02:00:00Z',
  },
  {
    user_id: 'p-nadia',
    name: 'Nadia Ismail',
    email: 'nadia@example.test',
    phone_number: null,
    date_of_birth: '1986-08-21',
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
    created_at: '2026-09-28T02:00:00Z',
  },
  // A patient without checks yet, and one with missing profile fields (FR_PAT_03).
  {
    user_id: 'p-ben',
    name: 'Ben Carter',
    email: null,
    phone_number: null,
    date_of_birth: null,
    clinic_location: null,
    profile_image_url: null,
  },
  // The doctors also have users rows (handle_new_user); the roster excludes them.
  {
    user_id: 'd-aria',
    name: 'Aria Demo',
    email: 'aria@example.test',
    phone_number: null,
    date_of_birth: null,
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
  },
  {
    user_id: 'd-ben',
    name: 'Ben Demo',
    email: 'ben.doctor@example.test',
    phone_number: null,
    date_of_birth: null,
    clinic_location: 'Demo Clinic, Kuala Lumpur',
    profile_image_url: null,
  },
];

export const SAMPLE_DOCTORS: DoctorRow[] = [
  { user_id: 'd-aria', display_name: 'Aria', specialty: 'Wound care', photo_url: null },
  { user_id: 'd-ben', display_name: 'Ben', specialty: null, photo_url: null },
];

/** The clinic (`clinic_settings`): neutral demo values. */
export const SAMPLE_CLINIC = { name: 'Demo Clinic', address: '1 Demo Street, Kuala Lumpur' };

/** The sample signed-in doctor (architecture §2.2). */
export const SAMPLE_SIGNED_IN = 'd-aria';

/**
 * The sample doctors' sign-in password (dev only; a test value, never a real
 * credential). Their emails are the doctors' users rows (aria@example.test,
 * ben.doctor@example.test).
 */
export const SAMPLE_PASSWORD = 'sample-password';

const tissueStep = (spec: CheckSpec) => Math.min(spec.checksAfter ?? 0, 5);

export function woundRow(
  id: string,
  patient: string,
  site: string,
  spec: CheckSpec,
  now: Date,
): WoundRow {
  const ppc = spec.pixelsPerCm === undefined ? PPC : spec.pixelsPerCm;
  const scale = ppc ?? PPC;
  const boxPx = (spec.boxCm2 ?? (spec.maskCm2 ?? 10) * 1.3) * scale * scale;
  const created = new Date(now.getTime() - spec.daysAgo * DAY - (spec.hoursEarlier ?? 0) * HOUR);
  return {
    id,
    user_id: patient,
    image_url: `sample/${patient}/${id}.jpg`,
    bounding_boxes: [{ x: 0, y: 0, width: 100, height: boxPx / 100 }],
    pixelsPerCm: ppc,
    wound_type: site,
    tissue_composition:
      spec.maskCm2 === undefined
        ? null
        : {
            total_pixels: Math.round(spec.maskCm2 * scale * scale),
            tissues: {
              granulation: { percent: 65 - 6 * tissueStep(spec) },
              slough: { percent: 25 + 4 * tissueStep(spec) },
              necrotic: { percent: 10 + 2 * tissueStep(spec) },
            },
          },
    created_at: created.toISOString(),
  };
}

export function sampleWounds(now: Date): WoundRow[] {
  return PATIENT_SITES.flatMap(({ patient, site, scenario, checks }) =>
    checks.map((spec, i) =>
      woundRow(
        `${scenario}-${i}`,
        patient,
        site,
        { ...spec, daysAgo: spec.daysAgo + shiftOf(patient), checksAfter: checks.length - 1 - i },
        now,
      ),
    ),
  );
}

/** Notes on some latest checks (N1: written by Aria, edited by Ben). */
export function sampleNotes(now: Date): NoteRow[] {
  // An hour after the note's check, on the patient's shifted timeline.
  const at = (patient: string, daysAgo: number) =>
    new Date(now.getTime() - (daysAgo + shiftOf(patient)) * DAY + HOUR).toISOString();
  return [
    {
      id: 'n-1',
      wound_id: 'S1-5',
      patient_id: 'p-aisyah',
      doctor_id: 'd-aria',
      body: 'Keep the foam dressing; change it daily.',
      created_at: at('p-aisyah', 0),
      updated_at: at('p-aisyah', 0),
      updated_by: 'd-ben',
    },
    {
      id: 'n-2',
      wound_id: 'S3a-3',
      patient_id: 'p-priya',
      doctor_id: 'd-aria',
      body: 'No change this week. Send another check in 7 days.',
      created_at: at('p-priya', 0),
      updated_at: at('p-priya', 0),
      updated_by: null,
    },
    {
      id: 'n-4',
      wound_id: 'S1-3',
      patient_id: 'p-aisyah',
      doctor_id: 'd-aria',
      body: 'Wound edges look healthier. Keep the leg raised when sitting.',
      created_at: at('p-aisyah', 14),
      updated_at: at('p-aisyah', 14),
      updated_by: null,
    },
    {
      id: 'n-5',
      wound_id: 'S1-2',
      patient_id: 'p-aisyah',
      doctor_id: 'd-ben',
      body: 'Dressing changed as planned. Pain is lower than last week.',
      created_at: at('p-aisyah', 21),
      updated_at: at('p-aisyah', 21),
      updated_by: null,
    },
    {
      id: 'n-3',
      wound_id: 'S6-5',
      patient_id: 'p-farid',
      doctor_id: 'd-ben',
      body: 'Healing well since the outline checks started.',
      created_at: at('p-farid', 0),
      updated_at: at('p-farid', 0),
      updated_by: null,
    },
  ];
}

/**
 * Saved AI recommendations by scenario (N3): S1 and S6 ready, S2 held back by
 * the safety check, S3a failed; every other check has none. Neutral demo text.
 */
export const SAMPLE_RECOMMENDATIONS: Record<string, SnapshotRow> = {
  S1: {
    status: 'ready',
    recommendation: {
      dressing_categories: [{ code: 'foam', name: 'Foam dressing' }],
      explanation: 'Suited to moderate fluid and mostly healthy tissue.',
      cautions: [],
    },
  },
  S6: {
    status: 'ready',
    recommendation: {
      dressing_categories: [
        { code: 'hydrocolloid', name: 'Hydrocolloid' },
        { code: 'foam', name: 'Foam dressing' },
      ],
      explanation: 'Low fluid and a clean wound bed.',
      cautions: ['Check the skin around the wound at each change.'],
    },
  },
  S2: { status: 'safety_blocked', recommendation: null },
  S3a: { status: 'failed', recommendation: null },
};

// ---------------------------------------------------------------------------
// T.I.M.E. assessments (plan §3 decision 45): one per check with tissue data,
// confirmed 10 minutes after the check, with the check's tissue shares. Checks
// without tissue data (box only, e.g. the latest S8 check) have none. S1's
// latest: the patient corrected moisture and edge. Neutral demo values.

const ASSESSMENT_VALUES: Record<string, { infection: string; moisture: string; edge: string }> = {
  S1: { infection: 'Not infected', moisture: 'Moderate', edge: 'Advancing' },
  S2: { infection: 'Locally infected', moisture: 'High', edge: 'Non-advancing' },
  S3a: { infection: 'Not infected', moisture: 'High', edge: 'Rolled/undermined' },
};
const DEFAULT_VALUES = { infection: 'Not infected', moisture: 'Low', edge: 'Advancing' };

/** The check's assessment row, or null when it has none. */
export function sampleAssessment(wound: WoundRow): AssessmentRow | null {
  const tissues = wound.tissue_composition?.tissues;
  if (!tissues) return null;
  const id = String(wound.id);
  const scenario = id.slice(0, id.lastIndexOf('-'));
  const latestS1 = id === `S1-${PATIENT_SITES.find((s) => s.scenario === 'S1')!.checks.length - 1}`;
  const confirmed = { source: 'model_confirmed' };
  const corrected = { source: 'manual_correction' };
  return {
    id: `ta-${id}`,
    wound_id: id,
    granulation_pct: tissues.granulation?.percent ?? 0,
    slough_pct: tissues.slough?.percent ?? 0,
    necrotic_pct: tissues.necrotic?.percent ?? 0,
    ...(ASSESSMENT_VALUES[scenario] ?? DEFAULT_VALUES),
    ...(latestS1 ? { moisture: 'High', edge: 'Non-advancing' } : {}),
    field_provenance: {
      necrotic_pct: confirmed,
      slough_pct: confirmed,
      granulation_pct: confirmed,
      infection: confirmed,
      moisture: latestS1 ? corrected : confirmed,
      edge: latestS1 ? corrected : confirmed,
      notes: confirmed,
    },
    created_at: new Date(new Date(wound.created_at!).getTime() + 10 * 60 * 1000).toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Appointments (architecture §7 scenarios A1–A6), relative to `now`.

/** Malaysia date of `now` plus `days` ('2026-11-23'). */
export const mytDate = (now: Date, days = 0): string =>
  new Date(now.getTime() + 8 * HOUR + days * DAY).toISOString().slice(0, 10);

interface AppointmentSpec {
  id: string;
  patient: string;
  days: number;
  hour: number;
  type: 'in_clinic' | 'video';
  status: 'confirmed' | 'cancelled' | 'pending';
  /** Calendar event id; `missing` = the event is gone from the calendar (A5). */
  event: string | null;
  missing?: boolean;
}

const APPOINTMENTS: AppointmentSpec[] = [
  // A1 today / tomorrow, A2 video call with a Meet link.
  {
    id: 'a-1',
    patient: 'p-aisyah',
    days: 0,
    hour: 10,
    type: 'in_clinic',
    status: 'confirmed',
    event: 'ev-a1',
  },
  {
    id: 'a-2',
    patient: 'p-daniel',
    days: 0,
    hour: 15,
    type: 'video',
    status: 'confirmed',
    event: 'ev-a2',
  },
  {
    id: 'a-3',
    patient: 'p-priya',
    days: 1,
    hour: 11,
    type: 'in_clinic',
    status: 'confirmed',
    event: 'ev-a3',
  },
  {
    id: 'a-4',
    patient: 'p-farid',
    days: 3,
    hour: 14,
    type: 'video',
    status: 'confirmed',
    event: 'ev-a4',
  },
  // A5 the row's calendar event is missing.
  {
    id: 'a-5',
    patient: 'p-kumar',
    days: 3,
    hour: 16,
    type: 'in_clinic',
    status: 'confirmed',
    event: 'ev-a5',
    missing: true,
  },
  // A3 past rows: confirmed and cancelled; a-9 holds a value the app never
  // writes ('pending'), shown as "Status unknown" (plan §3 decision 39).
  {
    id: 'a-6',
    patient: 'p-grace',
    days: -2,
    hour: 9,
    type: 'in_clinic',
    status: 'confirmed',
    event: 'ev-a6',
  },
  {
    id: 'a-7',
    patient: 'p-nadia',
    days: -5,
    hour: 13,
    type: 'video',
    status: 'cancelled',
    event: 'ev-a7',
  },
  {
    id: 'a-8',
    patient: 'p-lim',
    days: -9,
    hour: 10,
    type: 'in_clinic',
    status: 'confirmed',
    event: 'ev-a8',
  },
  {
    id: 'a-9',
    patient: 'p-daniel',
    days: -12,
    hour: 11,
    type: 'in_clinic',
    status: 'pending',
    event: 'ev-a9',
  },
];

const meetLink = (id: string) => `https://meet.google.com/demo-${id}`;

export function sampleAppointments(now: Date): AppointmentRow[] {
  return APPOINTMENTS.map((a) => ({
    id: a.id,
    user_id: a.patient,
    date: mytDate(now, a.days),
    time: `${String(a.hour).padStart(2, '0')}:00:00`,
    status: a.status,
    appointment_type: a.type,
    meet_link: a.type === 'video' ? meetLink(a.id) : null,
    google_event_id: a.event,
  }));
}

/** The clinic calendar: the rows' events (not A5's) plus A4, an event only in the calendar. */
export function sampleCalendarEvents(now: Date): CalendarEventRow[] {
  const at = (days: number, hour: number) =>
    `${mytDate(now, days)}T${String(hour).padStart(2, '0')}:00:00+08:00`;
  const rows = APPOINTMENTS.filter((a) => a.event && !a.missing).map((a) => ({
    eventId: a.event!,
    start: at(a.days, a.hour),
    end: at(a.days, a.hour + 1),
    title: 'Clinic appointment',
    status: a.status === 'cancelled' ? 'cancelled' : 'confirmed',
    meetLink: a.type === 'video' ? meetLink(a.id) : null,
    appointmentId: a.id,
  }));
  return [
    ...rows,
    {
      eventId: 'ev-staff',
      start: at(1, 9),
      end: at(1, 10),
      title: 'Department clinical review',
      status: 'confirmed',
      meetLink: null,
      appointmentId: null,
    },
  ];
}

/** A live change (FR_DAP_04): a new booking the day after tomorrow at 9:00. */
export function sampleLiveAppointment(now: Date, n: number): AppointmentRow {
  return {
    id: `a-live-${n}`,
    user_id: 'p-grace',
    date: mytDate(now, 2),
    time: '09:00:00',
    status: 'confirmed',
    appointment_type: 'in_clinic',
    meet_link: null,
    google_event_id: `ev-live-${n}`,
  };
}
