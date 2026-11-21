/**
 * CheckListRow (mirrors the app's CheckListRow): one check in a list:
 * thumbnail, date and time, area, optional `delta` (Checks) and
 * `tissueSummary` ("Granulation 65%", neutral text), and the review chip.
 * Selected rows are tinted with a primary left edge and aria-current. Default
 * or compact (48px thumbnail, for Notes). All values arrive formatted.
 */
import type { ReactNode } from 'react';

import { ReviewChip, type ReviewChipProps } from '@/components/wound/ReviewChip';
import { WoundThumbnail } from '@/components/wound/WoundThumbnail';
import { cn } from '@/lib/cn';

export interface CheckListRowProps {
  date: string;
  time?: string | null;
  area: string;
  thumbnailSrc: string | null;
  /** The thumbnail's image is still loading (not missing). */
  thumbnailLoading?: boolean;
  review: Pick<ReviewChipProps, 'status' | 'doctorName'>;
  delta?: ReactNode;
  tissueSummary?: string | null;
  selected?: boolean;
  compact?: boolean;
  onSelect?: () => void;
}

export function CheckListRow({
  date,
  time,
  area,
  thumbnailSrc,
  thumbnailLoading = false,
  review,
  delta,
  tissueSummary,
  selected = false,
  compact = false,
  onSelect,
}: CheckListRowProps) {
  const body = (
    <>
      <WoundThumbnail
        src={thumbnailSrc}
        loading={thumbnailLoading}
        alt={`Check photo, ${date}`}
        size={compact ? 'sm' : 'md'}
      />
      <div className="flex min-w-none flex-1 flex-col gap-xs">
        <div className="flex items-baseline justify-between gap-sm">
          <span
            className={cn(
              'truncate text-body-sm',
              selected ? 'font-semibold text-heading' : 'text-body',
            )}
          >
            {date}
          </span>
          {time && <span className="shrink-0 text-label-sm text-secondary">{time}</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <span className={cn('text-label-md', selected ? 'text-primary' : 'text-heading')}>
            {area}
          </span>
          {tissueSummary && <span className="text-label-sm text-secondary">{tissueSummary}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-sm">
          {delta}
          <ReviewChip status={review.status} doctorName={review.doctorName} />
        </div>
      </div>
    </>
  );
  const cls = cn(
    'flex w-full items-center gap-smd border-l-4 p-smd text-left',
    selected ? 'border-primary bg-surface-selected' : 'border-transparent hover:bg-surface-subtle',
  );
  return onSelect ? (
    <button
      type="button"
      aria-current={selected || undefined}
      onClick={onSelect}
      className={cn(cls, 'focus-visible:outline-2 focus-visible:outline-primary')}
    >
      {body}
    </button>
  ) : (
    <div aria-current={selected || undefined} className={cls}>
      {body}
    </div>
  );
}
