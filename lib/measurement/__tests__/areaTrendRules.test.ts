// Ported from ~/VerdaSense/test/measurement/area_trend_rules_test.dart.
import {
  AREA_TREND_DECREASE_THRESHOLD,
  AREA_TREND_INCREASE_THRESHOLD,
  AREA_TREND_LOOKBACK_MAX_MS,
  AREA_TREND_LOOKBACK_MIN_MS,
  AREA_TREND_MIN_SPAN_MS,
  AREA_TREND_TARGET_MS,
  type AreaPoint,
  measuredAreaTrend,
} from '@/lib/measurement';

const DAY = 24 * 60 * 60 * 1000;
const t0 = Date.UTC(2026, 8, 1);

/** A calibrated check `day` days after t0 with box area `box` cm² and optional mask area. */
function p(
  day: number,
  box: number,
  o: { mask?: number; calibrated?: boolean; dated?: boolean } = {},
): AreaPoint {
  return {
    at: o.dated === false ? null : new Date(t0 + day * DAY),
    box: { value: box, calibrated: o.calibrated ?? true, source: 'box' },
    mask: o.mask === undefined ? null : { value: o.mask, calibrated: true, source: 'mask' },
  };
}

const down = 'decreasing';
const up = 'increasing';
const flat = 'noClearChange';
const none = 'notEnoughData';

it('provisional constants', () => {
  expect(AREA_TREND_LOOKBACK_MIN_MS).toBe(14 * DAY);
  expect(AREA_TREND_LOOKBACK_MAX_MS).toBe(28 * DAY);
  expect(AREA_TREND_TARGET_MS).toBe(21 * DAY);
  expect(AREA_TREND_MIN_SPAN_MS).toBe(14 * DAY);
  expect(AREA_TREND_DECREASE_THRESHOLD).toBe(0.1);
  expect(AREA_TREND_INCREASE_THRESHOLD).toBe(0.1);
});

describe('not enough data', () => {
  it('fewer than 2 usable checks', () => {
    expect(measuredAreaTrend([])).toBe(none);
    expect(measuredAreaTrend([p(0, 10)])).toBe(none);
  });
  it('span under 14 days', () => {
    expect(measuredAreaTrend([p(0, 10), p(13, 5)])).toBe(none);
  });
  it('px² and undated checks are ignored', () => {
    expect(measuredAreaTrend([p(0, 10, { calibrated: false }), p(21, 5)])).toBe(none);
    expect(measuredAreaTrend([p(0, 10, { dated: false }), p(21, 5)])).toBe(none);
    expect(measuredAreaTrend([p(0, 100, { calibrated: false }), p(0, 10), p(21, 9.5)])).toBe(flat);
  });
  it('a baseline of 0', () => {
    expect(measuredAreaTrend([p(0, 0), p(21, 5)])).toBe(none);
  });
});

describe('main comparison (14–28 days, nearest 21)', () => {
  it('thresholds: exactly ±10% counts; just inside is no clear change', () => {
    expect(measuredAreaTrend([p(0, 10), p(21, 9)])).toBe(down);
    expect(measuredAreaTrend([p(0, 10), p(21, 11)])).toBe(up);
    expect(measuredAreaTrend([p(0, 10), p(21, 9.01)])).toBe(flat);
    expect(measuredAreaTrend([p(0, 10), p(21, 10.99)])).toBe(flat);
  });
  it('picks the check nearest 21 days inside the window', () => {
    expect(measuredAreaTrend([p(2, 20), p(9, 10), p(30, 9)])).toBe(down);
    expect(measuredAreaTrend([p(2, 9), p(9, 10), p(30, 10.5)])).toBe(flat);
  });
  it('tie: the older check wins', () => {
    expect(measuredAreaTrend([p(16, 20), p(22, 17.5), p(40, 17)])).toBe(down);
  });
  it('the last two checks alone are never the comparison', () => {
    expect(measuredAreaTrend([p(9, 10), p(29, 20), p(30, 10)])).toBe(flat);
  });
});

describe('fallback: last 3 checks', () => {
  it('no check in the window, consistent direction: first → last of the three', () => {
    expect(measuredAreaTrend([p(0, 10), p(1, 9.5), p(30, 8)])).toBe(down);
    expect(measuredAreaTrend([p(0, 10), p(1, 10.5), p(30, 12)])).toBe(up);
  });
  it('direction flips: no clear change', () => {
    expect(measuredAreaTrend([p(0, 10), p(1, 12), p(30, 8)])).toBe(flat);
  });
  it('fewer than 3 checks: not enough data', () => {
    expect(measuredAreaTrend([p(0, 10), p(40, 5)])).toBe(none);
  });
  it('the last three must span 14 days', () => {
    expect(measuredAreaTrend([p(0, 20), p(40, 10), p(41, 9), p(42, 8)])).toBe(none);
  });
});

describe('same method', () => {
  it('all compared checks have mask area: mask values are used', () => {
    expect(measuredAreaTrend([p(0, 10, { mask: 5 }), p(21, 10, { mask: 4 })])).toBe(down);
  });
  it('latest run only: earlier box checks are ignored after a switch to mask', () => {
    expect(measuredAreaTrend([p(0, 10), p(21, 10, { mask: 4 })])).toBe(none);
    expect(measuredAreaTrend([p(0, 30), p(1, 10, { mask: 5 }), p(22, 10, { mask: 4 })])).toBe(down);
  });
  it('latest run only: a switch back to box starts a box run', () => {
    expect(measuredAreaTrend([p(0, 10, { mask: 5 }), p(21, 9), p(42, 8)])).toBe(down);
  });
  it('Leg case: older box checks + 2 mask checks 2 minutes apart → not enough checks', () => {
    const pt = (at: number, box: number, mask?: number): AreaPoint => ({
      at: new Date(at),
      box: { value: box, calibrated: true, source: 'box' },
      mask: mask === undefined ? null : { value: mask, calibrated: true, source: 'mask' },
    });
    const may = pt(Date.UTC(2026, 4, 7, 2, 26), 131.6);
    const jun = pt(Date.UTC(2026, 5, 17, 18, 4), 170.5);
    const nov1 = pt(Date.UTC(2026, 10, 15, 10, 28, 33), 485.7, 91856 / (19.2665 * 19.2665));
    const nov2 = pt(Date.UTC(2026, 10, 15, 10, 30, 22), 86.0, 75636 / (44.9962 * 44.9962));
    expect(measuredAreaTrend([may, jun, nov1, nov2])).toBe(none);
  });
});
