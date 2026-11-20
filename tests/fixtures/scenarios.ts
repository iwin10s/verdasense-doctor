/**
 * The §13 measurement scenarios (architecture §13), built exactly as the
 * Flutter harness built them on 20 Nov 2026: now = 20 Nov 2026 09:00 MYT,
 * scale 40 px/cm (1 cm² = 1,600 px²), one box 100 px wide with area 1.3× the
 * mask unless a box area is given. Test fixtures only (CLAUDE.md).
 */
import type { MeasureCheck } from '@/lib/measurement';

export const NOW = new Date(Date.UTC(2026, 10, 20, 1));
const PPC = 40;
const DAY = 24 * 60 * 60 * 1000;

interface Spec {
  daysAgo: number;
  maskCm2?: number;
  boxCm2?: number;
  pixelsPerCm?: number | null;
  tissue?: boolean;
}

export function scenarioCheck(site: string, spec: Spec): MeasureCheck {
  const ppc = spec.pixelsPerCm === undefined ? PPC : spec.pixelsPerCm;
  const scale = ppc ?? PPC;
  const boxPx = (spec.boxCm2 ?? (spec.maskCm2 ?? 10) * 1.3) * scale * scale;
  const tissue = spec.tissue ?? true;
  return {
    id: `${site}-${spec.daysAgo}`,
    createdAt: new Date(NOW.getTime() - spec.daysAgo * DAY),
    woundType: site,
    boxes: [{ width: 100, height: boxPx / 100 }],
    pixelsPerCm: ppc,
    maskPixels:
      tissue && spec.maskCm2 !== undefined ? Math.round(spec.maskCm2 * scale * scale) : null,
  };
}

const mask = (site: string, rows: [number, number][]) =>
  rows.map(([daysAgo, maskCm2]) => scenarioCheck(site, { daysAgo, maskCm2 }));

export const SCENARIOS: Record<string, MeasureCheck[]> = {
  S1: mask('Left leg', [
    [35, 25.2],
    [28, 23.8],
    [21, 22.1],
    [14, 20.5],
    [7, 18.4],
    [0, 16.8],
  ]),
  S2: mask('Right heel', [
    [21, 9.0],
    [14, 9.4],
    [7, 10.1],
    [0, 11.2],
  ]),
  S3a: mask('Abdomen', [
    [21, 14.7],
    [14, 14.5],
    [7, 14.4],
    [0, 14.2],
  ]),
  S3b: mask('Abdomen', [
    [30, 14.7],
    [12, 13.0],
    [0, 14.9],
  ]),
  S4: mask('Head', [[0, 4.2]]),
  S5: mask('Default Wound', [
    [7, 6.4],
    [0, 6.0],
  ]),
  S6: [
    scenarioCheck('Sacrum', { daysAgo: 42, boxCm2: 40.0, tissue: false }),
    scenarioCheck('Sacrum', { daysAgo: 35, boxCm2: 38.0, tissue: false }),
    ...mask('Sacrum', [
      [21, 30.0],
      [14, 28.5],
      [7, 27.0],
      [0, 25.5],
    ]),
  ],
  S7: [
    scenarioCheck('Forearm', { daysAgo: 21, maskCm2: 6.2 }),
    scenarioCheck('Forearm', { daysAgo: 14, maskCm2: 6.0 }),
    scenarioCheck('Forearm', { daysAgo: 0, maskCm2: 5.5, pixelsPerCm: null }),
  ],
  S8: [
    scenarioCheck('Thigh', { daysAgo: 21, maskCm2: 11.5 }),
    scenarioCheck('Thigh', { daysAgo: 14, maskCm2: 11.0 }),
    scenarioCheck('Thigh', { daysAgo: 0, boxCm2: 13.0, tissue: false }),
  ],
};
