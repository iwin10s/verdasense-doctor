/**
 * Architecture §13: every value must equal what the Flutter code produced
 * (run 20 Nov 2026). U+00A0 sits inside dates exactly as in Flutter's
 * formatters; the §13 table prints it as a space.
 */
import { cellsOf, EXPECTED } from '@/tests/fixtures/expected13';
import { SCENARIOS } from '@/tests/fixtures/scenarios';

describe('architecture §13 scenarios match the Flutter values exactly', () => {
  it.each(Object.keys(EXPECTED))('%s', (name) => {
    expect(cellsOf(SCENARIOS[name]!)).toEqual(EXPECTED[name]);
  });

  it('covers all nine scenarios', () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(Object.keys(EXPECTED).sort());
  });
});
