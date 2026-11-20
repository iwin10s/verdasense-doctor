/**
 * Wound area, ported from the patient app's lib/measurement/wound_area.dart
 * (same rules, same test cases). Area = total_pixels / pixelsPerCm² for the
 * AI outline, or the sum of the boxes for box-only checks.
 * `wounds.wound_area_cm2` is never used (architecture §2.4).
 */

/** How an area was measured: the AI outline (mask) or the patient's boxes. */
export type AreaSource = 'mask' | 'box';

/** cm² when `calibrated`, otherwise px². Box areas are approximate. */
export interface WoundArea {
  readonly value: number;
  readonly calibrated: boolean;
  readonly source: AreaSource;
}

export interface BoxSize {
  readonly width: number;
  readonly height: number;
}

export const isApproximate = (area: WoundArea): boolean => area.source === 'box';

const usableScale = (pixelsPerCm: number | null | undefined): pixelsPerCm is number =>
  pixelsPerCm != null && pixelsPerCm > 0;

/**
 * Mask area in cm²: maskPixels (tissue_composition.total_pixels) ÷ pixelsPerCm².
 * Null without a positive pixel count or a usable scale.
 */
export function maskArea(
  maskPixels: number | null | undefined,
  pixelsPerCm: number | null | undefined,
): WoundArea | null {
  if (maskPixels == null || maskPixels <= 0) return null;
  if (!usableScale(pixelsPerCm)) return null;
  return { value: maskPixels / (pixelsPerCm * pixelsPerCm), calibrated: true, source: 'mask' };
}

/**
 * Box area: the sum of width × height of every box (original-image pixels),
 * divided by pixelsPerCm² when a scale is set. No boxes → 0. Overlapping boxes
 * are counted twice (pinned app behaviour).
 */
export function boxArea(
  boxes: readonly BoxSize[],
  pixelsPerCm: number | null | undefined,
): WoundArea {
  const calibrated = usableScale(pixelsPerCm);
  if (boxes.length === 0) return { value: 0, calibrated, source: 'box' };
  let total = 0;
  for (const box of boxes) total += box.width * box.height;
  if (calibrated)
    return { value: total / (pixelsPerCm * pixelsPerCm), calibrated: true, source: 'box' };
  return { value: total, calibrated: false, source: 'box' };
}

/** The area to show for one check: mask area when possible, otherwise box area. */
export function checkWoundArea(input: {
  boxes: readonly BoxSize[];
  pixelsPerCm: number | null | undefined;
  maskPixels: number | null | undefined;
}): WoundArea {
  return maskArea(input.maskPixels, input.pixelsPerCm) ?? boxArea(input.boxes, input.pixelsPerCm);
}
