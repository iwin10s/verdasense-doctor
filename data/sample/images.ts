/**
 * Sample check images: flat placeholder SVGs (data URLs), not wound photos.
 * The wound shape grows with the check's area; the outline view adds a dashed
 * AI outline, the tissue map paints the tissue shares. Colours come from the
 * tokens. Dev only (behind DATA_SOURCE=sample).
 */
import type { CheckImages } from '@/data/storage';
import type { Check } from '@/data/types';
import { checkArea } from '@/lib/measurement';
import { colors } from '@/styles/tokens';

const svg = (body: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">${body}</svg>`);

export function sampleImages(check: Check): CheckImages {
  const area = checkArea(check);
  const cm2 = area.calibrated ? area.value : area.value / 1600;
  const rx = Math.round(30 + Math.sqrt(Math.max(cm2, 1)) * 14);
  const ry = Math.round(rx * 0.62);
  const skin = `<rect width="320" height="200" fill="${colors['surface-subtle']}"/>`;
  const wound = `<ellipse cx="160" cy="100" rx="${rx}" ry="${ry}" fill="${colors['danger-border']}"/>`;
  const photo = svg(skin + wound);
  const outline = check.maskPixels
    ? svg(
        skin +
          wound +
          `<ellipse cx="160" cy="100" rx="${rx + 4}" ry="${ry + 4}" fill="none" stroke="${colors.primary}" stroke-width="3" stroke-dasharray="8 5"/>`,
      )
    : null;
  const t = check.tissue;
  const tissueMap = t
    ? svg(
        skin +
          `<ellipse cx="160" cy="100" rx="${rx}" ry="${ry}" fill="${colors['tissue-granulation']}"/>` +
          `<ellipse cx="${160 + rx * 0.35}" cy="${100 - ry * 0.2}" rx="${Math.round(rx * Math.sqrt(t.slough) * 0.9)}" ry="${Math.round(ry * Math.sqrt(t.slough) * 0.9)}" fill="${colors['tissue-slough']}"/>` +
          `<ellipse cx="${160 - rx * 0.4}" cy="${100 + ry * 0.25}" rx="${Math.round(rx * Math.sqrt(t.necrotic) * 0.9)}" ry="${Math.round(ry * Math.sqrt(t.necrotic) * 0.9)}" fill="${colors['tissue-necrotic']}"/>`,
      )
    : null;
  return { photo, outline, tissueMap };
}
