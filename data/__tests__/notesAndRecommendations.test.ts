import { NO_RECOMMENDATION, parseSnapshotRow } from '@/data/recommendations';
import { createSampleStore, sampleRepositories } from '@/data/sample/repositories';
import { NOW } from '@/tests/fixtures/scenarios';

describe('recommendation snapshots → card state', () => {
  it('ready: dressing names (code when no name), explanation, cautions', () => {
    expect(
      parseSnapshotRow({
        status: 'ready',
        recommendation: {
          dressing_categories: [{ code: 'foam', name: 'Foam dressing' }, { code: 'alginate' }],
          explanation: ' Moderate fluid. ',
          cautions: ['Watch the edges.', ' '],
          extra: 'ignored',
        },
      }),
    ).toEqual({
      state: 'ready',
      categories: ['Foam dressing', 'alginate'],
      reason: 'Moderate fluid.',
      cautions: ['Watch the edges.'],
    });
  });
  it.each([
    ['safety_blocked', 'blocked'],
    ['failed', 'failed'],
    ['interrupted', 'failed'],
    ['pending', 'none'],
    ['stale', 'none'],
    ['review_needed', 'none'],
  ])('%s → %s', (status, state) => {
    expect(parseSnapshotRow({ status, recommendation: null }).state).toBe(state);
  });
  it('no snapshot, or ready without content → none', () => {
    expect(parseSnapshotRow(null)).toEqual(NO_RECOMMENDATION);
    expect(parseSnapshotRow({ status: 'ready', recommendation: null })).toEqual(NO_RECOMMENDATION);
  });
});

describe('sample notes: one per check', () => {
  it('save inserts a note by the signed-in doctor, then a second save updates it (author kept)', async () => {
    const repos = sampleRepositories(createSampleStore(NOW, { latencyMs: 0 }));
    const created = await repos.notes.save({
      patientId: 'p-daniel',
      checkId: 'S2-3',
      body: '  First.  ',
    });
    expect(created).toMatchObject({
      checkId: 'S2-3',
      doctorId: 'd-aria',
      body: 'First.',
      updatedBy: null,
    });
    const edited = await repos.notes.save({
      patientId: 'p-daniel',
      checkId: 'S2-3',
      body: 'Second.',
    });
    expect(edited).toMatchObject({
      id: created.id,
      doctorId: 'd-aria',
      body: 'Second.',
      updatedBy: 'd-aria',
    });
    const mine = (await repos.notes.listForPatient('p-daniel')).filter((n) => n.checkId === 'S2-3');
    expect(mine).toHaveLength(1);
  });
  it("editing another doctor's note keeps the author and stamps the editor (N1)", async () => {
    const repos = sampleRepositories(createSampleStore(NOW, { latencyMs: 0 }));
    const n = await repos.notes.save({ patientId: 'p-farid', checkId: 'S6-5', body: 'Updated.' });
    expect(n).toMatchObject({ doctorId: 'd-ben', updatedBy: 'd-aria' });
  });
});
