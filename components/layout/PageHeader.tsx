/** PageHeader: the page's h1, an optional count ("24 patients") and actions on the right. */
import type { ReactNode } from 'react';

export function PageHeader({
  title,
  count,
  actions,
}: {
  title: string;
  /** "24 patients", or a Skeleton while loading. */
  count?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-md">
      <div className="flex items-baseline gap-sm">
        <h1 className="text-headline-md text-heading">{title}</h1>
        {count && <span className="text-body-sm text-secondary">{count}</span>}
      </div>
      {actions && <div className="flex items-center gap-sm">{actions}</div>}
    </div>
  );
}
