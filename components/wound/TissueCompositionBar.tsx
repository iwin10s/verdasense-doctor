/**
 * TissueCompositionBar (mirrors the app's TissueCompositionBar): one bar of
 * granulation / slough / necrotic shares. No text inside the segments
 * (architecture §2.4); the labelled numbers live in TissueLegend beside it, and
 * the bar has an accessible summary. Drawn as SVG so widths need no inline
 * styles. `full` (12px) or `compact` (8px); without data (null, or no positive
 * share; NaN and negatives count as 0), a "not available" line instead.
 */
import { cn } from '@/lib/cn';
import { roundPercentsTo100 } from '@/lib/format';

export interface TissueShares {
  granulation: number;
  slough: number;
  necrotic: number;
}

export interface TissueCompositionBarProps {
  tissue: TissueShares | null;
  size?: 'full' | 'compact';
  className?: string;
}

export function TissueCompositionBar({
  tissue,
  size = 'full',
  className,
}: TissueCompositionBarProps) {
  const clean = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const shares = tissue && [
    clean(tissue.granulation),
    clean(tissue.slough),
    clean(tissue.necrotic),
  ];
  const total = shares ? shares[0]! + shares[1]! + shares[2]! : 0;
  if (!shares || total === 0) {
    return (
      <p className={cn('text-body-sm text-secondary', className)}>
        Tissue breakdown unavailable for this check.
      </p>
    );
  }
  const [g, s, n] = roundPercentsTo100(shares);
  const parts = [
    {
      key: 'granulation',
      share: (shares[0]! / total) * 100,
      fill: 'fill-tissue-granulation',
      stroke: '',
    },
    {
      key: 'slough',
      share: (shares[1]! / total) * 100,
      fill: 'fill-tissue-slough',
      stroke: 'stroke-tissue-slough-edge',
    },
    {
      key: 'necrotic',
      share: (shares[2]! / total) * 100,
      fill: 'fill-tissue-necrotic',
      stroke: '',
    },
  ];
  let x = 0;
  return (
    <svg
      role="img"
      aria-label={`Tissue: granulation ${g}%, slough ${s}%, necrotic ${n}%`}
      className={cn(
        'w-full overflow-hidden rounded-md border border-border',
        size === 'full' ? 'h-smd' : 'h-sm',
        className,
      )}
      preserveAspectRatio="none"
      viewBox="0 0 100 10"
    >
      <rect width="100" height="10" className="fill-surface-subtle" />
      {parts.map((p) => {
        const rect = (
          <rect
            key={p.key}
            data-tissue={p.key}
            x={x}
            width={p.share}
            height="10"
            className={cn(p.fill, p.stroke)}
            strokeWidth={p.stroke ? 0.6 : 0}
          />
        );
        x += p.share;
        return rect;
      })}
    </svg>
  );
}
