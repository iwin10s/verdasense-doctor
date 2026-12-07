import { type AssessmentRow, parseAssessmentRow } from '@/data/assessments';
import { sampleAssessment, sampleWounds } from '@/data/sample/rows';
import { NOW } from '@/tests/fixtures/scenarios';

const confirmed = { source: 'model_confirmed' };
const ROW: AssessmentRow = {
  id: 'ta-1',
  wound_id: 'w-1',
  granulation_pct: 60,
  slough_pct: 30,
  necrotic_pct: 10,
  infection: 'Not infected',
  moisture: 'Low',
  edge: 'Advancing',
  field_provenance: {
    necrotic_pct: confirmed,
    slough_pct: confirmed,
    granulation_pct: confirmed,
    infection: confirmed,
    moisture: confirmed,
    edge: confirmed,
    notes: confirmed,
  },
  created_at: '2026-11-19T01:10:00.000Z',
};

describe('time_assessments → TimeAssessment', () => {
  it('no row → null', () => {
    expect(parseAssessmentRow(null)).toBeNull();
    expect(parseAssessmentRow(undefined)).toBeNull();
  });

  it('values, check and date; all confirmed → nothing corrected', () => {
    const a = parseAssessmentRow(ROW)!;
    expect(a.checkId).toBe('w-1');
    expect(a.tissue).toEqual({ granulation: 60, slough: 30, necrotic: 10 });
    expect([a.infection, a.moisture, a.edge]).toEqual(['Not infected', 'Low', 'Advancing']);
    expect(a.assessedAt.toISOString()).toBe('2026-11-19T01:10:00.000Z');
    expect([...a.corrected]).toEqual([]);
    expect(a.correctedCount).toBe(0);
  });

  it('manual_correction and manual_entry count as corrected; each tissue share counts once', () => {
    const a = parseAssessmentRow({
      ...ROW,
      field_provenance: {
        ...ROW.field_provenance,
        granulation_pct: { source: 'manual_correction' },
        slough_pct: { source: 'manual_correction' },
        edge: { source: 'manual_entry' },
        notes: { source: 'manual_entry' },
      },
    })!;
    expect([...a.corrected].sort()).toEqual(['edge', 'tissue']);
    expect(a.correctedCount).toBe(3);
  });

  it('missing provenance: nothing marked corrected', () => {
    const a = parseAssessmentRow({ ...ROW, field_provenance: null })!;
    expect(a.correctedCount).toBe(0);
  });

  it('sample: S1 latest has two corrected values; box-only checks have none', () => {
    const wounds = sampleWounds(NOW);
    const s1Latest = parseAssessmentRow(sampleAssessment(wounds.find((w) => w.id === 'S1-5')!))!;
    expect(s1Latest.correctedCount).toBe(2);
    expect([...s1Latest.corrected].sort()).toEqual(['edge', 'moisture']);
    const s8Latest = wounds.filter((w) => String(w.id).startsWith('S8-')).at(-1)!;
    expect(sampleAssessment(s8Latest)).toBeNull();
  });
});
