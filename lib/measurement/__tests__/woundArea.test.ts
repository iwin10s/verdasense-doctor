// Ported from ~/VerdaSense/test/measurement/wound_area_test.dart.
import { boxArea, checkWoundArea, isApproximate, maskArea } from '@/lib/measurement';

const s = (width: number, height: number) => ({ width, height });

describe('boxArea', () => {
  it('single box, calibrated: px² ÷ ppc²', () => {
    expect(boxArea([s(100, 50)], 10)).toEqual({ value: 50, calibrated: true, source: 'box' });
  });
  it('several boxes are summed', () => {
    expect(boxArea([s(100, 50), s(20, 10)], 10)).toEqual({
      value: 52,
      calibrated: true,
      source: 'box',
    });
  });
  it('identical / overlapping boxes are counted twice (pinned)', () => {
    expect(boxArea([s(100, 100), s(100, 100)], null).value).toBe(20000);
  });
  it('no boxes → 0', () => {
    expect(boxArea([], 10)).toEqual({ value: 0, calibrated: true, source: 'box' });
    expect(boxArea([], null)).toEqual({ value: 0, calibrated: false, source: 'box' });
  });
  it.each([null, 0, -5])('no usable scale (ppc %s) → uncalibrated px²', (ppc) => {
    expect(boxArea([s(30, 40)], ppc)).toEqual({ value: 1200, calibrated: false, source: 'box' });
  });
});

/** Ported from ~/VerdaSense/test/measurement/legacy_formulas.dart (legacyCalculateArea). */
function legacyCalculateArea(
  boxes: { width: number; height: number }[],
  pixelsPerCm: number | null,
): number {
  if (boxes.length === 0) return 0;
  let totalPixelArea = 0;
  for (const box of boxes) totalPixelArea += box.width * box.height;
  if (pixelsPerCm !== null && pixelsPerCm > 0) return totalPixelArea / (pixelsPerCm * pixelsPerCm);
  return totalPixelArea;
}

it('equivalence with _calculateArea before T-a', () => {
  const boxSets = [[], [s(100, 50)], [s(123.4, 56.7), s(8.9, 10.1)], [s(3024, 4032)]];
  for (const boxes of boxSets) {
    for (const ppc of [null, 0, -1, 1, 37.8, 112.5]) {
      expect(boxArea(boxes, ppc).value, `${JSON.stringify(boxes)} ppc=${ppc}`).toBe(
        legacyCalculateArea(boxes, ppc),
      );
    }
  }
});

describe('mask area', () => {
  it('total_pixels / ppc², marked mask and calibrated', () => {
    const a = maskArea(4000, 20)!;
    expect(a.value).toBe(10);
    expect(a.calibrated).toBe(true);
    expect(a.source).toBe('mask');
    expect(isApproximate(a)).toBe(false);
  });
  it('no pixels, zero pixels or no usable scale → null', () => {
    expect(maskArea(null, 20)).toBeNull();
    expect(maskArea(0, 20)).toBeNull();
    expect(maskArea(4000, null)).toBeNull();
    expect(maskArea(4000, 0)).toBeNull();
    expect(maskArea(4000, -1)).toBeNull();
  });
  it('checkWoundArea: mask when possible, otherwise box (approx.)', () => {
    const boxes = [s(100, 100)];
    expect(checkWoundArea({ boxes, pixelsPerCm: 20, maskPixels: 4000 }).source).toBe('mask');
    const box = checkWoundArea({ boxes, pixelsPerCm: 20, maskPixels: null });
    expect([box.value, box.source, isApproximate(box)]).toEqual([25, 'box', true]);
    const px = checkWoundArea({ boxes, pixelsPerCm: null, maskPixels: 4000 });
    expect([px.value, px.calibrated, px.source]).toEqual([10000, false, 'box']);
  });
  it('boxArea stays box-sourced', () => {
    expect(boxArea([s(10, 10)], 10)).toEqual({ value: 1, calibrated: true, source: 'box' });
  });
});
