/**
 * DataTable: typed columns, optional row click (keyboard too), sticky header,
 * loading rows (skeletons) and an empty slot. Rows can be given flat (`rows`)
 * or under group header rows (`groups`, e.g. "Today, 20 Oct"). Cells receive
 * the row and return what to show; the table never formats or fetches.
 */
import type { ReactNode } from 'react';

import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
  /** Visually hidden header (e.g. a chevron column). */
  hideHeader?: boolean;
  /** Placeholder while loading (default: one text bar), e.g. avatar + two lines. */
  loadingCell?: () => ReactNode;
}

export interface DataTableProps<T> {
  caption: string;
  columns: readonly Column<T>[];
  rows?: readonly T[];
  groups?: readonly { label: string; rows: readonly T[] }[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  /** Accessible name for a clickable row, e.g. "Open Aisyah Rahman". */
  rowLabel?: (row: T) => string;
  loading?: boolean;
  loadingRows?: number;
  empty?: ReactNode;
  className?: string;
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  groups,
  getRowKey,
  onRowClick,
  rowLabel,
  loading = false,
  loadingRows = 5,
  empty,
  className,
}: DataTableProps<T>) {
  const allGroups = groups ?? [{ label: '', rows: rows ?? [] }];
  const isEmpty = !loading && allGroups.every((g) => g.rows.length === 0);

  const renderRow = (row: T) => (
    <tr
      key={getRowKey(row)}
      onClick={onRowClick ? () => onRowClick(row) : undefined}
      onKeyDown={
        onRowClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onRowClick(row);
              }
            }
          : undefined
      }
      tabIndex={onRowClick ? 0 : undefined}
      aria-label={onRowClick && rowLabel ? rowLabel(row) : undefined}
      className={cn(
        'border-b border-divider text-body-sm text-body last:border-b-0',
        onRowClick &&
          'cursor-pointer hover:bg-surface-subtle focus-visible:bg-surface-selected focus-visible:outline-none',
      )}
    >
      {columns.map((c) => (
        <td key={c.key} className={cn('px-md py-smd', c.align === 'right' && 'text-right')}>
          {c.cell(row)}
        </td>
      ))}
    </tr>
  );

  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full border-collapse text-left" aria-busy={loading || undefined}>
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-none bg-surface-subtle">
          <tr className="border-b border-divider">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  'px-md py-smd text-label-sm font-semibold text-secondary uppercase',
                  c.align === 'right' && 'text-right',
                )}
              >
                {c.hideHeader ? <span className="sr-only">{c.header}</span> : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: loadingRows }, (_, i) => (
              <tr key={`loading-${i}`} className="border-b border-divider">
                {columns.map((c) => (
                  <td key={c.key} className="px-md py-smd">
                    {c.loadingCell ? c.loadingCell() : <Skeleton shape="text" />}
                  </td>
                ))}
              </tr>
            ))}
          {!loading &&
            allGroups.map((g) => [
              g.label ? (
                <tr key={`group-${g.label}`} className="bg-surface-subtle">
                  <th
                    scope="rowgroup"
                    colSpan={columns.length}
                    className="px-md py-sm text-label-md text-heading"
                  >
                    {g.label}
                  </th>
                </tr>
              ) : null,
              ...g.rows.map(renderRow),
            ])}
          {isEmpty && empty && (
            <tr>
              <td colSpan={columns.length}>{empty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
