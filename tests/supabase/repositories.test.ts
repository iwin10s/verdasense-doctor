import { describe, expect, it, vi } from 'vitest';

import {
  NOTE_COLUMNS,
  SIGNED_URL_SECONDS,
  supabaseRepositories,
  WOUND_COLUMNS,
} from '@/data/supabase/repositories';
import { DataError } from '@/data/types';

import { callsOf, fakeClient, type Query } from './fakeClient';

const ok = (data: unknown) => ({ data, error: null });
const DOCTORS = [{ user_id: 'u-doc' }, { user_id: 'u-doc2' }];
const WOUND = {
  id: 41,
  user_id: 'p-1',
  image_url: '1700000000.jpg',
  bounding_boxes: [{ width: 100, height: 80 }],
  pixelsPerCm: 20,
  wound_type: 'Left heel',
  tissue_composition: { total_pixels: 4000, tissues: { granulation: { percent: 60 } } },
  created_at: '2026-11-20T02:00:00Z',
};
const NOTE = {
  id: 'n-1',
  wound_id: 41,
  patient_id: 'p-1',
  doctor_id: 'u-doc',
  body: 'Clean and dress daily.',
  created_at: '2026-11-21T02:00:00Z',
  updated_at: '2026-11-21T02:00:00Z',
  updated_by: null,
};
const last = (queries: Query[], table: string) => queries.filter((q) => q.table === table).at(-1);

describe('Supabase repositories (mocked client)', () => {
  it('roster excludes doctors by query (plan §4.2 option A)', async () => {
    const { client, queries } = fakeClient((q) =>
      q.table === 'doctors'
        ? ok(DOCTORS)
        : ok([{ user_id: 'p-1', name: 'Demo Patient', profile_image_url: 'p-1/me.jpg' }]),
    );
    const list = await supabaseRepositories(client).patients.list();
    expect(callsOf(last(queries, 'users'), 'not')).toEqual([['user_id', 'in', '(u-doc,u-doc2)']]);
    expect(list).toHaveLength(1);
    // Profile pictures stored as paths are signed, short-lived.
    expect(list[0]!.photoUrl).toBe('https://signed.example.test/p-1/me.jpg');
  });

  it('a doctor id is never a patient', async () => {
    const { client } = fakeClient((q) => (q.table === 'doctors' ? ok(DOCTORS) : ok(null)));
    await expect(supabaseRepositories(client).patients.get('u-doc2')).rejects.toMatchObject({
      kind: 'NotFound',
    });
  });

  it('checks: explicit columns without the stored area; area is derived later', async () => {
    const { client, queries } = fakeClient(() => ok([WOUND]));
    const [check] = await supabaseRepositories(client).checks.listForPatient('p-1');
    const q = last(queries, 'wounds');
    expect(callsOf(q, 'select')).toEqual([[WOUND_COLUMNS]]);
    expect(WOUND_COLUMNS).not.toMatch(/area/);
    expect(callsOf(q, 'eq')).toEqual([['user_id', 'p-1']]);
    expect(check).toMatchObject({ id: '41', pixelsPerCm: 20, maskPixels: 4000 });
  });

  it('checks: a {} tissue row loads; any other malformed row still fails the list', async () => {
    const tolerant = fakeClient(() => ok([WOUND, { ...WOUND, id: 43, tissue_composition: {} }]));
    const checks = await supabaseRepositories(tolerant.client).checks.listForClinic();
    expect(checks.map((c) => c.id)).toEqual(['41', '43']);
    expect(checks[1]).toMatchObject({ tissue: null, maskPixels: null });

    // Owner decision (14 Dec 2026): never drop a check silently; the screen shows its error.
    const broken = fakeClient(() => ok([WOUND, { id: 42, image_url: 'x' }]));
    await expect(supabaseRepositories(broken.client).checks.listForClinic()).rejects.toThrow();
  });

  it('notes: a new note inserts exactly wound_id, patient_id, doctor_id, body', async () => {
    const { client, queries } = fakeClient((q) =>
      q.calls.some((c) => c[0] === 'insert') ? ok(NOTE) : ok(null),
    );
    const note = await supabaseRepositories(client).notes.save({
      patientId: 'p-1',
      checkId: '41',
      body: '  Clean and dress daily.  ',
    });
    const insert = queries.find((q) => callsOf(q, 'insert').length > 0)!;
    expect(callsOf(insert, 'insert')).toEqual([
      [{ wound_id: '41', patient_id: 'p-1', doctor_id: 'u-doc', body: 'Clean and dress daily.' }],
    ]);
    expect(callsOf(insert, 'select')).toEqual([[NOTE_COLUMNS]]);
    expect(queries.some((q) => callsOf(q, 'upsert').length > 0)).toBe(false);
    expect(note).toMatchObject({ id: 'n-1', checkId: '41', updatedBy: null });
  });

  it("notes: an existing note updates only body, by id (any doctor's note, decision 3)", async () => {
    const { client, queries } = fakeClient((q) =>
      callsOf(q, 'update').length > 0
        ? ok({ ...NOTE, body: 'Edited', updated_by: 'u-doc2' })
        : ok({ id: 'n-1' }),
    );
    const note = await supabaseRepositories(client).notes.save({
      patientId: 'p-1',
      checkId: '41',
      body: 'Edited',
    });
    const update = queries.find((q) => callsOf(q, 'update').length > 0)!;
    expect(callsOf(update, 'update')).toEqual([[{ body: 'Edited' }]]);
    expect(callsOf(update, 'eq')).toEqual([['id', 'n-1']]);
    expect(queries.some((q) => callsOf(q, 'insert').length > 0)).toBe(false);
    expect(note.updatedBy).toBe('u-doc2');
  });

  it('notes: losing the insert race (unique wound_id) edits the winning note', async () => {
    let lookups = 0;
    const { client, queries } = fakeClient((q) => {
      if (callsOf(q, 'insert').length) return { data: null, error: { code: '23505' } };
      if (callsOf(q, 'update').length) return ok({ ...NOTE, body: 'Mine' });
      return ok(lookups++ === 0 ? null : { id: 'n-1' });
    });
    await supabaseRepositories(client).notes.save({
      patientId: 'p-1',
      checkId: '41',
      body: 'Mine',
    });
    expect(
      callsOf(
        queries.find((q) => callsOf(q, 'update').length)!,
        'update',
      ),
    ).toEqual([[{ body: 'Mine' }]]);
  });

  it('notes: a refused write is a DataError without the raw message', async () => {
    const { client } = fakeClient((q) =>
      callsOf(q, 'insert').length
        ? { data: null, error: { code: '42501', message: 'row with body "secret"' } }
        : ok(null),
    );
    const error = await supabaseRepositories(client)
      .notes.save({ patientId: 'p-1', checkId: '41', body: 'x' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DataError);
    expect(error).toMatchObject({ kind: 'NotAllowed' });
    expect(String((error as Error).message)).not.toMatch(/secret/);
  });

  it('session: only an active doctor; doctor columns are the granted ones', async () => {
    const { client, queries } = fakeClient(() =>
      ok({ user_id: 'u-doc', display_name: 'Aria', specialty: 'Wound care' }),
    );
    const me = await supabaseRepositories(client).session.currentDoctor();
    const q = last(queries, 'doctors');
    expect(callsOf(q, 'select')).toEqual([['user_id, display_name, specialty']]);
    expect(callsOf(q, 'eq')).toEqual([
      ['user_id', 'u-doc'],
      ['active', true],
    ]);
    expect(me).toMatchObject({ displayName: 'Aria', photoUrl: null });

    const none = fakeClient(() => ok(null));
    await expect(supabaseRepositories(none.client).session.currentDoctor()).rejects.toMatchObject({
      kind: 'NotAllowed',
    });
  });

  it('sign-in: wrong password → InvalidCredentials; a patient account is signed out with the same message', async () => {
    const wrong = fakeClient(() => ok(null));
    wrong.raw.auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: { status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' },
    } as never);
    await expect(
      supabaseRepositories(wrong.client).session.signIn('a@example.test', 'x'),
    ).rejects.toMatchObject({ kind: 'InvalidCredentials' });

    const patient = fakeClient(() => ok(null));
    patient.raw.rpc.mockResolvedValueOnce({ data: false, error: null } as never);
    await expect(
      supabaseRepositories(patient.client).session.signIn('p@example.test', 'right'),
    ).rejects.toMatchObject({ kind: 'InvalidCredentials' });
    expect(patient.raw.rpc).toHaveBeenCalledWith('is_doctor');
    expect(patient.raw.auth.signOut).toHaveBeenCalled();

    const doctor = fakeClient(() => ok(null));
    await supabaseRepositories(doctor.client).session.signIn('d@example.test', 'right');
    expect(doctor.raw.auth.signOut).not.toHaveBeenCalled();
  });

  it('sign-in: only wrong credentials say "incorrect"; other errors show the failure banner', async () => {
    for (const error of [
      { status: 400, code: 'email_not_confirmed', message: 'Email not confirmed' },
      { status: 401, message: 'Invalid API key' },
      { status: 429, code: 'over_request_rate_limit', message: 'Rate limit' },
    ]) {
      const { client, raw } = fakeClient(() => ok(null));
      raw.auth.signInWithPassword.mockResolvedValueOnce({ data: {}, error } as never);
      await expect(
        supabaseRepositories(client).session.signIn('a@example.test', 'x'),
      ).rejects.toMatchObject({ kind: 'Unexpected' });
    }
    const old = fakeClient(() => ok(null));
    old.raw.auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: { status: 400, message: 'Invalid login credentials' },
    } as never);
    await expect(
      supabaseRepositories(old.client).session.signIn('a@example.test', 'x'),
    ).rejects.toMatchObject({ kind: 'InvalidCredentials' });
  });

  it('password reset: links to /update-password; a failure (rate limit) is not hidden', async () => {
    const { client, raw } = fakeClient(() => ok(null));
    const repos = supabaseRepositories(client, { siteUrl: 'https://clinic.example.test' });
    await expect(repos.session.requestPasswordReset('x@example.test')).resolves.toBeUndefined();
    expect(raw.auth.resetPasswordForEmail).toHaveBeenCalledWith('x@example.test', {
      redirectTo: 'https://clinic.example.test/update-password',
    });
    raw.auth.resetPasswordForEmail.mockResolvedValueOnce({
      data: null,
      error: {
        status: 429,
        code: 'over_email_send_rate_limit',
        message: 'Email rate limit exceeded',
      },
    } as never);
    await expect(repos.session.requestPasswordReset('x@example.test')).rejects.toMatchObject({
      kind: 'Unexpected',
    });
    raw.auth.resetPasswordForEmail.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(repos.session.requestPasswordReset('x@example.test')).rejects.toMatchObject({
      kind: 'Network',
    });
  });

  it('update password: exchanges the code, then updateUser({ password }) only', async () => {
    const exchange = vi.fn(async () => ({ data: {}, error: null }));
    const updateUser = vi.fn(async () => ({ data: {}, error: null }));
    const { client, raw } = fakeClient(() => ok(null));
    Object.assign(raw.auth, { exchangeCodeForSession: exchange, updateUser });
    const repos = supabaseRepositories(client);
    expect(await repos.session.beginPasswordUpdate('code-1')).toBe(true);
    expect(exchange).toHaveBeenCalledWith('code-1');
    await repos.session.updatePassword('long-enough-1');
    expect(updateUser).toHaveBeenCalledWith({ password: 'long-enough-1' });

    exchange.mockResolvedValueOnce({
      data: {},
      error: { status: 403, code: 'otp_expired' },
    } as never);
    expect(await repos.session.beginPasswordUpdate('used')).toBe(false);
    raw.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: null } as never);
    expect(await repos.session.beginPasswordUpdate(null)).toBe(false);
    updateUser.mockResolvedValueOnce({
      data: {},
      error: { status: 422, code: 'weak_password' },
    } as never);
    await expect(repos.session.updatePassword('x')).rejects.toMatchObject({ kind: 'Unexpected' });
  });

  it('storage: the app layout, signed for an hour; a missing layer is null', async () => {
    const createSignedUrls = vi.fn(async (paths: string[]) => ({
      data: paths.map((path, i) =>
        i === 2
          ? { path, signedUrl: '', error: 'Object not found' }
          : { path, signedUrl: `https://s.example.test/${path}?token=t`, error: null },
      ),
      error: null,
    }));
    const { client, raw } = fakeClient(() => ok(null), {
      storage: { from: vi.fn(() => ({ createSignedUrls })) },
    });
    const repos = supabaseRepositories(client);
    const [check] = await supabaseRepositories(
      fakeClient(() => ok([WOUND])).client,
    ).checks.listForPatient('p-1');
    const images = await repos.storage.imagesFor(check!);
    expect(raw.storage.from).toHaveBeenCalledWith('wound-images');
    expect(createSignedUrls).toHaveBeenCalledWith(
      [
        'p-1/original_wound/1700000000.jpg',
        'p-1/overlay_wound/1700000000.jpg_overlay.webp',
        'p-1/tissue_classification/1700000000.jpg_tissue.webp',
      ],
      SIGNED_URL_SECONDS,
    );
    expect(SIGNED_URL_SECONDS).toBe(3600);
    expect(images.photo).toMatch(/original_wound/);
    expect(images.tissueMap).toBeNull();
  });

  it("recommendations: the check's assessment, then its newest snapshot", async () => {
    const { client, queries } = fakeClient((q) =>
      q.table === 'time_assessments'
        ? ok({ id: 'ta-1' })
        : ok({
            status: 'ready',
            recommendation: { dressing_categories: [{ name: 'Foam dressing' }] },
          }),
    );
    const rec = await supabaseRepositories(client).recommendations.latestForCheck('41');
    const snap = last(queries, 'recommendation_snapshots');
    expect(callsOf(snap, 'eq')).toEqual([['assessment_id', 'ta-1']]);
    expect(callsOf(snap, 'order')).toEqual([['created_at', { ascending: false }]]);
    expect(rec).toMatchObject({ state: 'ready', categories: ['Foam dressing'] });

    const none = fakeClient(() => ok(null));
    expect(
      (await supabaseRepositories(none.client).recommendations.latestForCheck('41')).state,
    ).toBe('none');
  });

  it('appointments: stored status kept (lowercase in, mapped by the parser)', async () => {
    const { client } = fakeClient(() =>
      ok([
        { id: 1, user_id: 'p-1', date: '2026-11-24', time: '09:00:00', status: 'confirmed' },
        { id: 2, user_id: 'p-1', date: '2026-11-25', time: '10:00:00', status: 'cancelled' },
      ]),
    );
    const list = await supabaseRepositories(client).appointments.listForClinic();
    expect(list.map((a) => a.status)).toEqual(['confirmed', 'cancelled']);
  });

  it('calendar: calls list-clinic-events with the range; any failure is Network', async () => {
    const { client, raw } = fakeClient(() => ok(null));
    raw.functions.invoke.mockResolvedValueOnce({
      data: {
        events: [
          {
            eventId: 'ev-1',
            start: '2026-11-24T09:00:00+08:00',
            appointmentId: '1',
            appointmentStatus: 'confirmed',
          },
        ],
      },
      error: null,
    } as never);
    const repos = supabaseRepositories(client);
    const events = await repos.calendar.listClinicEvents('2026-10-23', '2027-01-20');
    expect(raw.functions.invoke).toHaveBeenCalledWith('list-clinic-events', {
      body: { from: '2026-10-23', to: '2027-01-20' },
    });
    expect(events[0]).toMatchObject({ eventId: 'ev-1', appointmentId: '1' });
    raw.functions.invoke.mockResolvedValueOnce({ data: null, error: { status: 502 } } as never);
    await expect(repos.calendar.listClinicEvents('2026-10-23', '2027-01-20')).rejects.toMatchObject(
      {
        kind: 'Network',
      },
    );
  });

  it('not signed in → NotSignedIn', async () => {
    const { client, raw } = fakeClient(() => ok(null));
    raw.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: null } as never);
    await expect(supabaseRepositories(client).session.currentDoctor()).rejects.toMatchObject({
      kind: 'NotSignedIn',
    });
  });
});
