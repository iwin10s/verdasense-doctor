/**
 * The Progress tab's summary strip (Stitch "Patient Detail - Progress Tab"):
 * wound size trend, area with "Change since <date>", checks tracked. §11:
 * no "Based on the last 3 checks", no "Total reduction"; "—" without a trend.
 */
import { AreaTrendBadge } from '@/components';
import { detailCopy } from '@/features/patient-detail/copy';
import type { ProgressSummaryView } from '@/features/patient-detail/model';

const copy = detailCopy.progress;
const label = 'text-label-sm text-secondary uppercase';
const cell = 'flex flex-col justify-center gap-xs py-sm md:px-md md:first:pl-none md:last:pr-none';

export function ProgressSummary({ summary }: { summary: ProgressSummaryView }) {
  return (
    <section
      aria-label={copy.summaryLabel}
      className="grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-surface p-md md:grid-cols-3 md:divide-x md:divide-y-0"
    >
      <div className={cell}>
        <span className={label}>{copy.trendLabel}</span>
        <AreaTrendBadge trend={summary.trend} size="lg" />
      </div>
      <div className={cell}>
        <span className={label}>{copy.areaLabel}</span>
        <div className="flex flex-wrap items-baseline gap-sm">
          <span className="text-headline-md text-heading">{summary.area}</span>
        </div>
        <span className="text-body-sm text-secondary">
          {summary.changeLabel}:{' '}
          <span className="font-semibold whitespace-nowrap text-body">{summary.change ?? '—'}</span>
        </span>
      </div>
      <div className={cell}>
        <span className={label}>{copy.checksLabel}</span>
        <span className="text-headline-md text-heading">{summary.checks}</span>
        {summary.dateRange && (
          <span className="text-body-sm text-secondary">{summary.dateRange}</span>
        )}
      </div>
    </section>
  );
}
