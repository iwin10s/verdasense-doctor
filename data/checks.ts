/**
 * Checks (`public.wounds` rows), shaped like the patient app's wound entity:
 * `bounding_boxes`, `pixelsPerCm` (camelCase column), `wound_type`,
 * `tissue_composition` { total_pixels, tissues: { <kind>: { percent } } }.
 * `wound_area_cm2` is never read (architecture §2.4): area comes from
 * lib/measurement.
 */
import { z } from 'zod';

import type { Check, TissueShares } from '@/data/types';

const boxSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number(),
  height: z.number(),
});
const tissueEntry = z.object({ percent: z.number() }).nullish();

/** A JSON string → its value; blank or invalid → null; anything else as is. */
function decodeJsonString(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  if (value.trim() === '') return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

const tissueCompositionSchema = z.object({
  total_pixels: z.number(),
  tissues: z
    .object({ granulation: tissueEntry, slough: tissueEntry, necrotic: tissueEntry })
    .partial(),
});

export const woundRowSchema = z.object({
  id: z.union([z.string(), z.number()]),
  user_id: z.string(),
  image_url: z.string(),
  bounding_boxes: z.array(boxSchema).nullish(),
  pixelsPerCm: z.number().nullish(),
  wound_type: z.string().nullish(),
  // Read like the patient app's `TissueComposition.tryParse`: a JSON string is
  // decoded first; anything other than the full shape (e.g. `{}` typed in by
  // hand, a blank or invalid string) reads as "no tissue data".
  tissue_composition: z.preprocess(decodeJsonString, tissueCompositionSchema.nullish()).catch(null),
  created_at: z.string().nullish(),
});
/**
 * A row as sample data writes it (the preprocess step would widen
 * tissue_composition to unknown; strings are read but never written).
 */
export type WoundRow = Omit<z.input<typeof woundRowSchema>, 'tissue_composition'> & {
  tissue_composition?: z.input<typeof tissueCompositionSchema> | null;
};

function tissueOf(t: z.infer<typeof woundRowSchema>['tissue_composition']): TissueShares | null {
  if (!t) return null;
  const pct = (e: { percent: number } | null | undefined) => (e ? e.percent / 100 : 0);
  return {
    granulation: pct(t.tissues.granulation),
    slough: pct(t.tissues.slough),
    necrotic: pct(t.tissues.necrotic),
  };
}

export function parseWoundRow(row: unknown): Check {
  const r = woundRowSchema.parse(row);
  const created = r.created_at ? new Date(r.created_at) : null;
  return {
    id: String(r.id),
    patientId: r.user_id,
    imageUrl: r.image_url,
    createdAt: created && !Number.isNaN(created.getTime()) ? created : null,
    woundType: r.wound_type ?? null,
    boxes: (r.bounding_boxes ?? []).map((b) => ({ width: b.width, height: b.height })),
    pixelsPerCm: r.pixelsPerCm ?? null,
    maskPixels: r.tissue_composition?.total_pixels ?? null,
    tissue: tissueOf(r.tissue_composition),
  };
}

export interface ChecksRepository {
  /** Every check of every patient in the clinic (roster, live updates). */
  listForClinic(): Promise<Check[]>;
  listForPatient(patientId: string): Promise<Check[]>;
}
