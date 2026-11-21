/**
 * AreaTrendBadge (mirrors the app's AreaTrendBadge): the only trend copy
 * (architecture §2.4). Getting smaller (success), No clear change, Getting
 * larger (warning chip, as in Stitch), Not enough checks yet. Always an icon
 * plus the word; never colour alone. `lg` is the Progress summary's headline
 * size (Stitch "Patient Detail - Progress Tab").
 */
import { ArrowRight, Clock, type LucideIcon, TrendingDown, TrendingUp } from 'lucide-react';

import { cn } from '@/lib/cn';
import { type MeasuredAreaTrend, TREND_LABELS } from '@/lib/measurement';

const STYLES: Record<MeasuredAreaTrend, { icon: LucideIcon; className: string }> = {
  decreasing: { icon: TrendingDown, className: 'text-success' },
  noClearChange: { icon: ArrowRight, className: 'text-secondary' },
  increasing: {
    icon: TrendingUp,
    className: 'rounded-md border border-warning-border bg-warning-bg px-sm py-2xs text-warning',
  },
  notEnoughData: { icon: Clock, className: 'text-secondary' },
};

export function AreaTrendBadge({
  trend,
  size = 'md',
  className,
}: {
  trend: MeasuredAreaTrend;
  size?: 'md' | 'lg';
  className?: string;
}) {
  const s = STYLES[trend];
  const Icon = s.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-xs text-label-md whitespace-nowrap',
        s.className,
        size === 'lg' && 'gap-sm text-headline-md',
        className,
      )}
    >
      <Icon
        aria-hidden
        className={cn('shrink-0', size === 'lg' ? 'size-icon-md' : 'size-icon-sm')}
      />
      {TREND_LABELS[trend]}
    </span>
  );
}
