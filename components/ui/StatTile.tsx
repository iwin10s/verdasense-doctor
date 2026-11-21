/**
 * StatTile (mirrors the app's StatTile): an uppercase label, a value and an
 * optional caption, as in the Progress summary strip ("Wound size trend",
 * "Area", "Checks tracked"). The value is a node (text, a MetricValue or an
 * AreaTrendBadge) with an optional `aside` beside it (e.g. an AreaDeltaChip).
 * A missing value shows "—" with screen-reader text; a missing caption hides
 * its line. StatStrip lays tiles out in one card with dividers.
 */
import { Children, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { MISSING_NUMBER } from '@/lib/format';

export interface StatTileProps {
  label: string;
  value: ReactNode | null;
  aside?: ReactNode;
  caption?: string | null;
  className?: string;
}

export function StatTile({ label, value, aside, caption, className }: StatTileProps) {
  const missing = value === null || value === undefined || value === '';
  return (
    <div className={cn('flex min-w-none flex-col gap-xs', className)}>
      <span className="text-label-sm text-secondary uppercase">{label}</span>
      <div className="flex flex-wrap items-baseline gap-sm text-headline-md text-heading">
        {missing ? (
          <>
            <span aria-hidden>{MISSING_NUMBER}</span>
            <span className="sr-only">Not available</span>
          </>
        ) : (
          value
        )}
        {aside}
      </div>
      {caption && <span className="text-label-sm text-secondary">{caption}</span>}
    </div>
  );
}

/** One card holding StatTiles side by side, divided by lines (stacked when narrow). */
export function StatStrip({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <section
      aria-label={label}
      className="grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-surface p-md md:auto-cols-fr md:grid-flow-col md:divide-x md:divide-y-0"
    >
      {Children.toArray(children).map((child, i) => (
        <div key={i} className="px-md py-sm">
          {child}
        </div>
      ))}
    </section>
  );
}
