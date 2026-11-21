/**
 * Pagination: "Showing 1–8 of 24 patients", Previous / page numbers / Next.
 * 40px targets; the current page is aria-current. Pages are 1-based.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/cn';

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  /** Plural noun for the summary: "patients", "appointments". */
  itemLabel: string;
  onChange: (page: number) => void;
}

const btn =
  'flex h-touch min-w-touch items-center justify-center gap-xs rounded-lg border border-border px-smd text-label-md disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary';

export function Pagination({ page, pageSize, total, itemLabel, onChange }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-smd">
      <p className="text-body-sm text-secondary">
        Showing {from}–{to} of {total} {itemLabel}
      </p>
      <div className="flex items-center gap-sm">
        <button
          type="button"
          className={cn(btn, 'bg-surface text-body')}
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft aria-hidden className="size-icon-sm" />
          Previous
        </button>
        {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`Page ${n}`}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => onChange(n)}
            className={cn(
              btn,
              n === page
                ? 'border-primary bg-primary text-on-primary'
                : 'bg-surface text-body hover:bg-surface-subtle',
            )}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          className={cn(btn, 'bg-surface text-body')}
          disabled={page >= pageCount}
          onClick={() => onChange(page + 1)}
        >
          Next
          <ChevronRight aria-hidden className="size-icon-sm" />
        </button>
      </div>
    </nav>
  );
}
