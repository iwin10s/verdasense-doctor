/**
 * MetricValue (mirrors the app's MetricValue): a wound-area value with an
 * optional label. `method` is required so a box area is never shown as exact
 * ("approx." prefix, as in the app). Missing or not available → a visible "—"
 * (hidden from screen readers) plus screen-reader text "No measurement".
 * Sizes large (28px metric) and medium (17px).
 */
import { cn } from '@/lib/cn';
import { formatArea } from '@/lib/format';

export interface MetricValueProps {
  value: number | null;
  state: 'calibrated' | 'uncalibrated' | 'notAvailable';
  method: 'box' | 'mask';
  label?: string;
  size?: 'large' | 'medium';
  className?: string;
}

export function MetricValue({
  value,
  state,
  method,
  label,
  size = 'large',
  className,
}: MetricValueProps) {
  const text =
    state === 'notAvailable'
      ? formatArea(null, { calibrated: true })
      : formatArea(value, { calibrated: state === 'calibrated', approximate: method === 'box' });
  const missing = text === '—';
  return (
    <div className={cn('flex flex-col', className)}>
      {label && <span className="text-label-sm text-secondary uppercase">{label}</span>}
      <span
        className={cn(size === 'large' ? 'text-metric-display' : 'text-title-md', 'text-heading')}
      >
        {missing ? (
          <>
            <span aria-hidden>{text}</span>
            <span className="sr-only">No measurement</span>
          </>
        ) : (
          text
        )}
      </span>
    </div>
  );
}
