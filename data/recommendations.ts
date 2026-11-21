/**
 * AI dressing recommendations (`recommendation_snapshots`, read through the
 * check's `time_assessments` row; plan §5 Notes tab). The website only reads
 * the saved snapshot; it never calls the recommendation service.
 *
 * Status mapping (snapshot → card state): ready → ready; safety_blocked →
 * blocked; failed / interrupted → failed; pending / stale / review_needed or
 * no snapshot → none. JSON fields as in the app's RecommendationResult
 * (`dressing_categories[].name`, `explanation`, `cautions`).
 */
import { z } from 'zod';

export type RecommendationState = 'ready' | 'none' | 'blocked' | 'failed';

export interface Recommendation {
  state: RecommendationState;
  categories: string[];
  reason: string | null;
  cautions: string[];
}

const recommendationJson = z
  .object({
    dressing_categories: z
      .array(z.object({ code: z.string().nullish(), name: z.string().nullish() }))
      .nullish(),
    explanation: z.string().nullish(),
    cautions: z.array(z.string()).nullish(),
  })
  .passthrough();

export const snapshotRowSchema = z.object({
  status: z.string(),
  recommendation: recommendationJson.nullish(),
});
export type SnapshotRow = z.input<typeof snapshotRowSchema>;

export const NO_RECOMMENDATION: Recommendation = {
  state: 'none',
  categories: [],
  reason: null,
  cautions: [],
};

export function parseSnapshotRow(row: unknown): Recommendation {
  if (row === null || row === undefined) return NO_RECOMMENDATION;
  const r = snapshotRowSchema.parse(row);
  if (r.status === 'safety_blocked') return { ...NO_RECOMMENDATION, state: 'blocked' };
  if (r.status === 'failed' || r.status === 'interrupted')
    return { ...NO_RECOMMENDATION, state: 'failed' };
  if (r.status !== 'ready' || !r.recommendation) return NO_RECOMMENDATION;
  const rec = r.recommendation;
  const text = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);
  return {
    state: 'ready',
    categories: (rec.dressing_categories ?? [])
      .map((c) => text(c.name) ?? text(c.code))
      .filter((c): c is string => c !== null),
    reason: text(rec.explanation),
    cautions: (rec.cautions ?? []).map((c) => c.trim()).filter(Boolean),
  };
}

export interface RecommendationsRepository {
  /** The latest saved recommendation for one check (its newest snapshot). */
  latestForCheck(checkId: string): Promise<Recommendation>;
}
