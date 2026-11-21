/**
 * TissueHistoryList (architecture §4 component map): one TissueCompositionBar
 * per check with date and area (latest, the one before, the first), one
 * TissueLegend, and the granulation change in points ("+30 pts", §2.4).
 * No text inside bar segments; percentages sit beside the bar.
 */
import { Info } from 'lucide-react';

import { TissueCompositionBar, TissueLegend } from '@/components';
import { detailCopy } from '@/features/patient-detail/copy';
import type { TissueHistoryView } from '@/features/patient-detail/model';

const copy = detailCopy.progress;
const NAMES = ['Granulation', 'Slough', 'Necrotic'] as const;

export function TissueHistoryList({
  history,
  checks,
}: {
  history: TissueHistoryView;
  checks: string;
}) {
  return (
    <section
      aria-labelledby="tissue-history-title"
      className="flex flex-col gap-md rounded-lg border border-border bg-surface p-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h2 id="tissue-history-title" className="text-title-md text-heading">
          {copy.tissueTitle}
        </h2>
        <TissueLegend withPercentages={false} />
      </div>
      {history.rows.length === 0 ? (
        <p className="text-body-sm text-secondary">{copy.noTissue}</p>
      ) : (
        <ul className="flex flex-col gap-md">
          {history.rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-xs">
              <div className="flex items-baseline justify-between gap-sm text-label-sm">
                <span className="font-semibold text-heading">
                  {r.date}
                  {r.tag && ` (${r.tag})`}
                </span>
                <span className="text-secondary">{copy.area(r.area)}</span>
              </div>
              <div className="flex items-center gap-smd">
                <TissueCompositionBar tissue={r.tissue} className="flex-1" />
                <span className="shrink-0 text-label-md text-body">
                  <span aria-hidden>{r.percents.map((p) => `${p}%`).join(' · ')}</span>
                  <span className="sr-only">
                    {r.percents.map((p, i) => `${NAMES[i]} ${p}%`).join(', ')}
                  </span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex items-center justify-between gap-sm border-t border-border pt-md text-label-sm text-secondary">
        <span className="flex min-w-none flex-1 items-center gap-xs">
          <Info aria-hidden className="size-icon-sm shrink-0" />
          {history.granulationChange ??
            (history.rows.length === 1 ? copy.oneTissue : copy.noTissue)}
        </span>
        <span className="shrink-0 whitespace-nowrap">{checks}</span>
      </div>
    </section>
  );
}
