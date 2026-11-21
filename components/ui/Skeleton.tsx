/**
 * Skeleton: a pulsing placeholder while data loads. Shapes text, row, card
 * and chart. Hidden from screen readers; the surrounding region announces
 * loading (StateView or aria-busy).
 */
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

const skeletonVariants = cva('animate-pulse rounded-md bg-surface-subtle', {
  variants: {
    shape: {
      text: 'h-icon-sm w-full',
      row: 'h-thumb-sm w-full',
      card: 'h-panel w-full rounded-lg',
      chart: 'h-list-col w-full rounded-lg',
      circle: 'size-avatar-sm rounded-full',
    },
  },
  defaultVariants: { shape: 'text' },
});

export interface SkeletonProps extends VariantProps<typeof skeletonVariants> {
  className?: string;
}

export function Skeleton({ shape, className }: SkeletonProps) {
  return (
    <div
      aria-hidden
      data-testid="skeleton"
      className={cn(skeletonVariants({ shape }), className)}
    />
  );
}
