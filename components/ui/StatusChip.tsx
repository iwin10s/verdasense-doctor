/**
 * StatusChip (mirrors the app's StatusChip): a small pill with an icon and a
 * label. Tones success, warning, danger, primary, neutral. The icon is
 * required, so status is never shown by colour alone.
 */
import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

const chipVariants = cva(
  'inline-flex items-center gap-xs rounded-md border px-sm py-2xs text-label-sm font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        success: 'border-success-border bg-success-bg text-success',
        warning: 'border-warning-border bg-warning-bg text-warning',
        danger: 'border-danger-border bg-danger-bg text-danger',
        primary: 'border-primary-border bg-surface-selected text-primary',
        neutral: 'border-border bg-surface-subtle text-secondary',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export interface StatusChipProps extends VariantProps<typeof chipVariants> {
  label: string;
  icon: LucideIcon;
  className?: string;
}

export function StatusChip({ label, icon: Icon, tone, className }: StatusChipProps) {
  return (
    <span className={cn(chipVariants({ tone }), className)}>
      <Icon aria-hidden className="size-icon-sm" />
      {label}
    </span>
  );
}
