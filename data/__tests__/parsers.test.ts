import { parseWoundRow } from '@/data/checks';
import { parseNoteRow } from '@/data/notes';
import { parsePatientRow } from '@/data/patients';
import { parseDoctorRow } from '@/data/session';

describe('row parsers (Zod at the boundary, architecture §2.3)', () => {
  it('wounds: app column names; area inputs only, never wound_area_cm2', () => {
    const check = parseWoundRow({
      id: 42,
      user_id: 'p1',
      image_url: 'a/b.jpg',
      bounding_boxes: [{ x: 1, y: 2, width: 100, height: 33.28 }],
      pixelsPerCm: 40,
      wound_type: 'Left leg',
      tissue_composition: {
        total_pixels: 26880,
        tissues: {
          granulation: { percent: 65 },
          slough: { percent: 25 },
          necrotic: { percent: 10 },
        },
      },
      created_at: '2026-11-20T01:00:00Z',
      wound_area_cm2: 999,
    });
    expect(check).toEqual({
      id: '42',
      patientId: 'p1',
      imageUrl: 'a/b.jpg',
      createdAt: new Date('2026-11-20T01:00:00Z'),
      woundType: 'Left leg',
      boxes: [{ width: 100, height: 33.28 }],
      pixelsPerCm: 40,
      maskPixels: 26880,
      tissue: { granulation: 0.65, slough: 0.25, necrotic: 0.1 },
    });
    expect(JSON.stringify(check)).not.toContain('999');
  });
  it('wounds: missing boxes, scale, tissue and date', () => {
    const check = parseWoundRow({ id: 'w', user_id: 'p', image_url: 'x' });
    expect(check).toMatchObject({
      boxes: [],
      pixelsPerCm: null,
      maskPixels: null,
      tissue: null,
      createdAt: null,
      woundType: null,
    });
  });
  it('wounds: a malformed row fails loudly', () => {
    expect(() => parseWoundRow({ id: 1, image_url: 'x' })).toThrow();
  });
  it.each([
    ['an empty object', {}],
    ['no total_pixels', { tissues: { granulation: { percent: 60 } } }],
    ['no tissues', { total_pixels: 4000 }],
    ['an incomplete JSON string', '{"total_pixels": 4000}'],
    ['an invalid JSON string', '{total_pixels'],
    ['a blank string', '  '],
  ])('wounds: tissue_composition as %s reads as no tissue data', (_, tissue) => {
    const check = parseWoundRow({
      id: 'w',
      user_id: 'p',
      image_url: 'x',
      pixelsPerCm: 20,
      tissue_composition: tissue,
    });
    expect(check).toMatchObject({ tissue: null, maskPixels: null, pixelsPerCm: 20 });
  });
  it('wounds: tissue_composition as a JSON string is decoded, as the app does', () => {
    const check = parseWoundRow({
      id: 'w',
      user_id: 'p',
      image_url: 'x',
      tissue_composition: JSON.stringify({
        total_pixels: 4000,
        tissues: { granulation: { percent: 60 }, slough: { percent: 40 } },
      }),
    });
    expect(check).toMatchObject({
      maskPixels: 4000,
      tissue: { granulation: 0.6, slough: 0.4, necrotic: 0 },
    });
  });
  it('users: blank fields become null (their lines hide)', () => {
    expect(
      parsePatientRow({ user_id: 'p', name: '  ', email: null, date_of_birth: 'not a date' }),
    ).toEqual({
      id: 'p',
      name: null,
      email: null,
      phone: null,
      dateOfBirth: null,
      clinicLocation: null,
      photoUrl: null,
      joinedAt: null,
    });
  });
  it('users: created_at becomes the join date', () => {
    expect(parsePatientRow({ user_id: 'p', created_at: '2026-09-01T02:00:00Z' }).joinedAt).toEqual(
      new Date('2026-09-01T02:00:00Z'),
    );
  });
  it('doctor_notes and doctors', () => {
    expect(
      parseNoteRow({
        id: 'n',
        wound_id: 7,
        patient_id: 'p',
        doctor_id: 'd',
        body: 'x',
        created_at: '2026-11-20T01:00:00Z',
        updated_at: '2026-11-20T02:00:00Z',
      }),
    ).toMatchObject({
      checkId: '7',
      updatedBy: null,
    });
    expect(parseDoctorRow({ user_id: 'd', display_name: 'Aria' })).toEqual({
      id: 'd',
      displayName: 'Aria',
      specialty: null,
      photoUrl: null,
    });
  });
});

describe('clock (architecture §2.2)', () => {
  it('sample repositories tell the time from their store', async () => {
    const { createSampleStore, sampleRepositories } = await import('@/data/sample/repositories');
    const at = new Date('2026-11-20T01:00:00Z');
    expect(sampleRepositories(createSampleStore(at, { latencyMs: 0 })).clock.now()).toBe(at);
  });
});
