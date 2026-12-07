/**
 * Supabase repositories (architecture §2.3; plan §4), chosen only with
 * DATA_SOURCE=supabase (data/source.ts). Every read runs as the signed-in
 * doctor, so Row Level Security (migrations 0001–0005) is the real boundary;
 * these functions add no access of their own.
 *
 * - Columns are named explicitly; the stored area column is never selected.
 *   Area comes from lib/measurement (total_pixels / pixelsPerCm²).
 * - The roster excludes doctors by query (plan §4.2 option A).
 * - Notes insert only wound_id, patient_id, doctor_id and body, and update
 *   only body, by id (the column grants of 0003 / 0005). No upsert.
 * - Rows go through the same Zod parsers as the sample data.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { parseAppointmentRow } from '@/data/appointments';
import { ASSESSMENT_COLUMNS, parseAssessmentRow } from '@/data/assessments';
import { parseCalendarEvent } from '@/data/calendar';
import { parseWoundRow } from '@/data/checks';
import { parseClinicRow } from '@/data/clinic';
import { systemClock } from '@/data/clock';
import { parseNoteRow } from '@/data/notes';
import { parsePatientRow, type UserRow } from '@/data/patients';
import { NO_RECOMMENDATION, parseSnapshotRow } from '@/data/recommendations';
import { parseDoctorRow } from '@/data/session';
import type { Repositories } from '@/data/source';
import type { CheckImages } from '@/data/storage';
import { rows, toDataError } from '@/data/supabase/errors';
import { liveFeed } from '@/data/supabase/live';
import { DataError } from '@/data/types';

export { browserClient } from '@/data/supabase/client';

export const USER_COLUMNS =
  'user_id, name, email, phone_number, date_of_birth, clinic_location, profile_image_url, created_at';
export const WOUND_COLUMNS =
  'id, user_id, image_url, bounding_boxes, pixelsPerCm, wound_type, tissue_composition, created_at';
export const NOTE_COLUMNS =
  'id, wound_id, patient_id, doctor_id, body, created_at, updated_at, updated_by';
/** The columns 0001 grants on `doctors` (there is no photo column). */
export const DOCTOR_COLUMNS = 'user_id, display_name, specialty';
export const APPOINTMENT_COLUMNS =
  'id, user_id, date, time, status, appointment_type, meet_link, google_event_id';

/** Signed image links are short-lived (architecture §2.10): one hour. */
export const SIGNED_URL_SECONDS = 60 * 60;
const WOUND_BUCKET = 'wound-images';
const PROFILE_BUCKET = 'profile-picture';

/** The app's storage layout (wound_repository `layerPath`). */
export const layerPaths = (userId: string, imageName: string) => ({
  photo: `${userId}/original_wound/${imageName}`,
  outline: `${userId}/overlay_wound/${imageName}_overlay.webp`,
  tissueMap: `${userId}/tissue_classification/${imageName}_tissue.webp`,
});

/** Supabase Auth's "wrong email or password" (code, or the older message). */
const isInvalidCredentials = (error: unknown) => {
  const e = error as { code?: string; message?: string };
  return e.code === 'invalid_credentials' || /invalid login credentials/i.test(e.message ?? '');
};

export interface SupabaseOptions {
  /** Where the password-reset email links to (`<site>/update-password`). */
  siteUrl?: string;
}

export function supabaseRepositories(
  client: SupabaseClient,
  options: SupabaseOptions = {},
): Repositories {
  const currentUserId = async () => {
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) throw new DataError('NotSignedIn');
    return data.user.id;
  };

  const doctorIds = async () =>
    (await rows(client.from('doctors').select('user_id'))).map(
      (d: { user_id: string }) => d.user_id,
    );

  /** Signs profile pictures stored as paths (the app does the same). */
  const withSignedPhotos = async (users: UserRow[]) => {
    const paths = users
      .map((u) => u.profile_image_url)
      .filter((p): p is string => !!p && !p.startsWith('http'));
    if (paths.length === 0) return users;
    const signed = await client.storage
      .from(PROFILE_BUCKET)
      .createSignedUrls(paths, SIGNED_URL_SECONDS)
      .catch(() => ({ data: null }));
    const byPath = new Map(
      (signed.data ?? []).map((s) => [s.path, s.error ? null : s.signedUrl] as const),
    );
    return users.map((u) =>
      u.profile_image_url && !u.profile_image_url.startsWith('http')
        ? { ...u, profile_image_url: byPath.get(u.profile_image_url) ?? null }
        : u,
    );
  };

  const findNote = async (checkId: string) =>
    rows(
      client.from('doctor_notes').select('id').eq('wound_id', checkId).maybeSingle(),
    ) as Promise<{
      id: string;
    } | null>;

  const updateBody = async (noteId: string, body: string) =>
    parseNoteRow(
      await rows(
        client.from('doctor_notes').update({ body }).eq('id', noteId).select(NOTE_COLUMNS).single(),
      ),
    );

  return {
    patients: {
      async list() {
        const ids = await doctorIds();
        let query = client.from('users').select(USER_COLUMNS);
        // Doctors are never patients (plan §4.2 option A).
        if (ids.length > 0) query = query.not('user_id', 'in', `(${ids.join(',')})`);
        const users = (await rows(query.order('name'))) as UserRow[];
        return (await withSignedPhotos(users)).map(parsePatientRow);
      },
      async get(id) {
        const ids = await doctorIds();
        if (ids.includes(id)) throw new DataError('NotFound');
        const user = (await rows(
          client.from('users').select(USER_COLUMNS).eq('user_id', id).maybeSingle(),
        )) as UserRow | null;
        if (!user) throw new DataError('NotFound');
        const [signed] = await withSignedPhotos([user]);
        return parsePatientRow(signed);
      },
    },

    checks: {
      async listForClinic() {
        const data = await rows(
          client.from('wounds').select(WOUND_COLUMNS).order('created_at', { ascending: true }),
        );
        return (data as unknown[]).map(parseWoundRow);
      },
      async listForPatient(patientId) {
        const data = await rows(
          client
            .from('wounds')
            .select(WOUND_COLUMNS)
            .eq('user_id', patientId)
            .order('created_at', { ascending: true }),
        );
        return (data as unknown[]).map(parseWoundRow);
      },
    },

    notes: {
      async listForClinic() {
        const data = await rows(client.from('doctor_notes').select(NOTE_COLUMNS));
        return (data as unknown[]).map(parseNoteRow);
      },
      async listForPatient(patientId) {
        const data = await rows(
          client
            .from('doctor_notes')
            .select(NOTE_COLUMNS)
            .eq('patient_id', patientId)
            .order('created_at', { ascending: false }),
        );
        return (data as unknown[]).map(parseNoteRow);
      },
      async save({ patientId, checkId, body }) {
        const text = body.trim();
        const existing = await findNote(checkId);
        if (existing) return updateBody(existing.id, text);
        const doctorId = await currentUserId();
        const inserted = await client
          .from('doctor_notes')
          .insert({ wound_id: checkId, patient_id: patientId, doctor_id: doctorId, body: text })
          .select(NOTE_COLUMNS)
          .single();
        if (!inserted.error) return parseNoteRow(inserted.data);
        // Another doctor saved this check's note first (wound_id is unique):
        // edit that note instead (decision 3, any doctor may edit).
        if ((inserted.error as { code?: string }).code === '23505') {
          const winner = await findNote(checkId);
          if (winner) return updateBody(winner.id, text);
        }
        throw toDataError(inserted.error);
      },
    },

    doctors: {
      async list() {
        const data = await rows(client.from('doctors').select(DOCTOR_COLUMNS));
        return (data as unknown[]).map(parseDoctorRow);
      },
    },

    session: {
      async currentDoctor() {
        const id = await currentUserId();
        const row = await rows(
          client
            .from('doctors')
            .select(DOCTOR_COLUMNS)
            .eq('user_id', id)
            .eq('active', true)
            .maybeSingle(),
        );
        if (!row) throw new DataError('NotAllowed');
        return parseDoctorRow(row);
      },
      async signIn(email, password) {
        let result;
        try {
          result = await client.auth.signInWithPassword({ email, password });
        } catch (thrown) {
          throw toDataError(thrown);
        }
        if (result.error) {
          // Wrong password and unknown email look the same to Supabase and
          // here (FR_DAU_03). Anything else (unconfirmed email, a bad key,
          // rate limit, server error) is not "incorrect": it shows the
          // "Couldn't sign in" banner instead of hiding the cause.
          if (isInvalidCredentials(result.error)) throw new DataError('InvalidCredentials');
          const kind = toDataError(result.error).kind;
          throw new DataError(kind === 'Network' ? 'Network' : 'Unexpected');
        }
        // A patient account never gets a dashboard session; the message is
        // the same as a wrong password, so it reveals nothing.
        const doctor = await rows(client.rpc('is_doctor')).catch(async (e: DataError) => {
          await client.auth.signOut();
          throw e;
        });
        if (doctor !== true) {
          await client.auth.signOut();
          throw new DataError('InvalidCredentials');
        }
      },
      async requestPasswordReset(email) {
        const redirectTo = options.siteUrl ? `${options.siteUrl}/update-password` : undefined;
        let result;
        try {
          result = await client.auth.resetPasswordForEmail(email, { redirectTo });
        } catch (thrown) {
          throw toDataError(thrown);
        }
        // Supabase answers the same for known and unknown addresses, so an
        // error here is never "no such doctor" (FR_DAU_04 holds); it is a
        // real failure (rate limit, email settings, network) and shows the
        // "Couldn't send the link" banner rather than a false "Check your email".
        if (result.error) {
          const kind = toDataError(result.error).kind;
          throw new DataError(kind === 'Network' ? 'Network' : 'Unexpected');
        }
      },
      async signOut() {
        await client.auth.signOut();
      },
      async beginPasswordUpdate(code) {
        try {
          if (code) {
            const { error } = await client.auth.exchangeCodeForSession(code);
            if (error) return false; // expired, used, or another browser
          }
          const { data } = await client.auth.getUser();
          return !!data.user;
        } catch {
          return false;
        }
      },
      async updatePassword(password) {
        let result;
        try {
          result = await client.auth.updateUser({ password });
        } catch (thrown) {
          throw toDataError(thrown);
        }
        if (result.error) {
          const kind = toDataError(result.error).kind;
          throw new DataError(kind === 'Network' ? 'Network' : 'Unexpected');
        }
      },
    },

    clinic: {
      async get() {
        const row = await rows(
          client.from('clinic_settings').select('name, address').maybeSingle(),
        );
        return parseClinicRow(row ?? {});
      },
    },

    storage: {
      async imagesFor(check): Promise<CheckImages> {
        const paths = layerPaths(check.patientId, check.imageUrl);
        const list = [paths.photo, paths.outline, paths.tissueMap];
        const { data, error } = await client.storage
          .from(WOUND_BUCKET)
          .createSignedUrls(list, SIGNED_URL_SECONDS);
        if (error) throw toDataError(error);
        // A missing file (no outline or tissue result) is null, never an error.
        const url = (path: string) => {
          const hit = (data ?? []).find((d) => d.path === path);
          return hit && !hit.error && hit.signedUrl ? hit.signedUrl : null;
        };
        return {
          photo: url(paths.photo),
          outline: url(paths.outline),
          tissueMap: url(paths.tissueMap),
        };
      },
    },

    recommendations: {
      async latestForCheck(checkId) {
        const assessment = (await rows(
          client.from('time_assessments').select('id').eq('wound_id', checkId).maybeSingle(),
        )) as { id: string } | null;
        if (!assessment) return NO_RECOMMENDATION;
        const snapshot = await rows(
          client
            .from('recommendation_snapshots')
            .select('status, recommendation')
            .eq('assessment_id', assessment.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        );
        return parseSnapshotRow(snapshot);
      },
    },

    assessments: {
      async forCheck(checkId) {
        // wound_id is unique: at most one assessment per check.
        return parseAssessmentRow(
          await rows(
            client
              .from('time_assessments')
              .select(ASSESSMENT_COLUMNS)
              .eq('wound_id', checkId)
              .maybeSingle(),
          ),
        );
      },
    },

    appointments: {
      async listForClinic() {
        const data = await rows(
          client
            .from('appointments')
            .select(APPOINTMENT_COLUMNS)
            .order('date', { ascending: true })
            .order('time', { ascending: true }),
        );
        return (data as unknown[]).map(parseAppointmentRow);
      },
    },

    calendar: {
      async listClinicEvents(from, to) {
        let result;
        try {
          result = await client.functions.invoke('list-clinic-events', { body: { from, to } });
        } catch {
          throw new DataError('Network');
        }
        // Any failure shows as "Google Calendar sync error" (decision 12).
        if (result.error || !Array.isArray(result.data?.events)) throw new DataError('Network');
        return (result.data.events as unknown[]).map(parseCalendarEvent);
      },
    },

    live: liveFeed(client),
    clock: systemClock,
  };
}
