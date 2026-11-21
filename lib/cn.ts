import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

import { radii, spacing, typography } from '@/styles/tokens';

/**
 * tailwind-merge only knows Tailwind's default scales. Without our token
 * names it reads `text-body-sm` as a text colour and drops it next to
 * `text-secondary`, and never merges `p-page` with `p-md`. Register the
 * type, spacing and radius tokens so conflicts resolve correctly.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: Object.keys(typography),
      spacing: Object.keys(spacing),
      radius: Object.keys(radii),
    },
  },
});

/** Joins class names and resolves Tailwind conflicts (architecture §1). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
