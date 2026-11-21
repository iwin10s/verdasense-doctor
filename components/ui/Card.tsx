/**
 * Card (mirrors AppCard): white surface, 1px border, 12px radius, no shadow.
 * Padding md (16px), lg (20px) or none. Purely a container.
 */
import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

const cardVariants = cva('rounded-lg border border-border bg-surface', {
  variants: { padding: { md: 'p-md', lg: 'p-page', none: 'p-none' } },
  defaultVariants: { padding: 'md' },
});

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export function Card({ padding, className, ...rest }: CardProps) {
  return <div className={cn(cardVariants({ padding }), className)} {...rest} />;
}
