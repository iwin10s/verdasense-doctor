import type { ReactNode } from 'react';

/**
 * ListRow (mirrors the app's ListRow): a label above a grey value, for side
 * panels. The value is text or a small element (a status chip); a missing
 * value hides the whole row (architecture §2.6).
 */
export function ListRow({ label, value }: { label: string; value: ReactNode }) {
  // Text or a chip (appointment status); a missing value hides the row.
  if (value == null || value === false || (typeof value === 'string' && value.trim() === ''))
    return null;
  return (
    <div className="flex flex-col gap-2xs border-b border-divider py-smd last:border-b-0">
      <dt className="text-label-sm text-secondary uppercase">{label}</dt>
      <dd className="text-body-sm text-body">{value}</dd>
    </div>
  );
}

/** Wraps ListRows in a description list. */
export function ListRows({ children }: { children: ReactNode }) {
  return <dl className="flex flex-col">{children}</dl>;
}
