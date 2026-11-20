import type { MeasuredAreaTrend } from '@/lib/measurement/areaTrendRules';

/** The only trend copy anywhere (architecture §2.4): AreaTrendBadge's four labels. */
export const TREND_LABELS: Readonly<Record<MeasuredAreaTrend, string>> = {
  decreasing: 'Getting smaller',
  noClearChange: 'No clear change',
  increasing: 'Getting larger',
  notEnoughData: 'Not enough checks yet',
};
