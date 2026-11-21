/**
 * AreaDeltaChip (mirrors the app's AreaDeltaChip): the change in area since an
 * earlier check: "↓ 2.1 cm² since 7 Oct". Smaller is success, larger warning,
 * no change neutral; the arrow and screen-reader words ("smaller by") carry
 * the meaning, never colour alone. Box areas are "approx.". The since date
 * arrives formatted (formatDateCompact).
 */
import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react';

import { cn } from '@/lib/cn';
import { formatArea, roundHalfAway } from '@/lib/format';

export interface AreaDeltaChipProps {
  delta: number;
  calibrated: boolean;
  approximate?: boolean;
  since?: string | null;
  className?: string;
}

export function AreaDeltaChip({
  delta,
  calibrated,
  approximate = false,
  since,
  className,
}: AreaDeltaChipProps) {
  const shown = roundHalfAway(delta, calibrated ? 1 : 0);
  const direction = shown < 0 ? 'smaller' : shown > 0 ? 'larger' : 'same';
  const Icon = direction === 'smaller' ? ArrowDown : direction === 'larger' ? ArrowUp : ArrowRight;
  const amount = formatArea(Math.abs(delta), { calibrated, approximate });
  const words =
    direction === 'smaller' ? 'smaller by' : direction === 'larger' ? 'larger by' : 'no change';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-xs rounded-md border px-sm py-2xs text-label-md whitespace-nowrap',
        direction === 'smaller' && 'border-success-border bg-success-bg text-success',
        direction === 'larger' && 'border-warning-border bg-warning-bg text-warning',
        direction === 'same' && 'border-border bg-surface-subtle text-secondary',
        className,
      )}
    >
      <Icon aria-hidden className="size-icon-sm" />
      <span className="sr-only">{words}</span>
      {direction === 'same' ? <span aria-hidden>No change</span> : <span>{amount}</span>}
      {since && <span className="font-normal">since {since}</span>}
    </span>
  );
}
