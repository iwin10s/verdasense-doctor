/**
 * TissueMapTimeline (architecture §4 component map, FR_HEA_02): every check's
 * tissue map, oldest → newest, with date and area and a TissueLegend. Checks
 * without a tissue result are marked "Tissue unavailable"; the latest is
 * outlined (and says so to screen readers).
 */
import { TissueLegend, WoundThumbnail } from '@/components';
import { detailCopy } from '@/features/patient-detail/copy';
import type { TimelineItem } from '@/features/patient-detail/model';
import { cn } from '@/lib/cn';

const copy = detailCopy.progress;

export interface TissueMapTimelineProps {
  items: readonly TimelineItem[];
  checks: string;
  mapOf: (id: string) => string | null;
  loadingFor: (id: string) => boolean;
}

export function TissueMapTimeline({ items, checks, mapOf, loadingFor }: TissueMapTimelineProps) {
  return (
    <section
      aria-labelledby="tissue-timeline-title"
      className="flex flex-col gap-md rounded-lg border border-border bg-surface p-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h2 id="tissue-timeline-title" className="text-title-md text-heading">
          {copy.timelineTitle}
        </h2>
        <span className="text-label-sm text-secondary">{checks}</span>
      </div>
      <TissueLegend withPercentages={false} />
      <ol className="grid grid-cols-2 gap-md sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <li
            key={item.id}
            aria-current={item.latest || undefined}
            className={cn(
              'flex flex-col items-center gap-sm rounded-lg border p-sm',
              item.latest
                ? 'border-2 border-primary bg-surface-selected'
                : 'border-border bg-surface',
            )}
          >
            <div className="aspect-square w-full">
              {item.hasTissue ? (
                <WoundThumbnail
                  src={mapOf(item.id)}
                  loading={loadingFor(item.id)}
                  alt={copy.tissueMapAlt(item.date)}
                  className="size-full"
                />
              ) : (
                <div className="flex size-full items-center justify-center rounded-lg border border-dashed border-border bg-surface-subtle p-sm text-center text-label-sm text-secondary">
                  {copy.tissueUnavailable}
                </div>
              )}
            </div>
            <div className="flex flex-col items-center text-center text-label-sm">
              <span className={cn('text-body', item.latest && 'font-semibold')}>{item.date}</span>
              <span className="font-semibold text-primary">
                {item.area}
                {item.baseline && ' (Baseline)'}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
