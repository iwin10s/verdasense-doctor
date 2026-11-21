/**
 * TissueLegend (mirrors the app's TissueLegend): each tissue colour next to
 * its name, with or without the percentage. Percentages are whole numbers that
 * sum to 100 (roundPercentsTo100), as in the app.
 */
import type { TissueShares } from '@/components/wound/TissueCompositionBar';
import { cn } from '@/lib/cn';
import { roundPercentsTo100 } from '@/lib/format';

const ITEMS = [
  { key: 'granulation', label: 'Granulation', dot: 'bg-tissue-granulation' },
  { key: 'slough', label: 'Slough', dot: 'border border-tissue-slough-edge bg-tissue-slough' },
  { key: 'necrotic', label: 'Necrotic', dot: 'bg-tissue-necrotic' },
] as const;

export interface TissueLegendProps {
  tissue?: TissueShares | null;
  withPercentages?: boolean;
  className?: string;
}

export function TissueLegend({ tissue, withPercentages = true, className }: TissueLegendProps) {
  const percents = tissue
    ? roundPercentsTo100([tissue.granulation, tissue.slough, tissue.necrotic])
    : null;
  return (
    <ul className={cn('flex flex-wrap gap-x-lg gap-y-sm', className)}>
      {ITEMS.map((item, i) => (
        <li key={item.key} className="flex items-center gap-sm text-body-sm text-body">
          <span aria-hidden className={cn('size-smd shrink-0 rounded-full', item.dot)} />
          {item.label}
          {withPercentages && percents && (
            <span className="font-semibold text-secondary">{percents[i]}%</span>
          )}
        </li>
      ))}
    </ul>
  );
}
