/**
 * Button (mirrors the app's AppButton). Variants: primary, secondary, tonal,
 * text, destructive; sizes md (48px) and sm (40px, the minimum touch target).
 * `loading` shows a spinner, sets aria-busy and blocks clicks. Never navigates
 * or fetches by itself: callers pass onClick (or use it inside a form).
 */
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2, type LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-sm rounded-lg text-button font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-on-primary hover:bg-primary-pressed',
        secondary: 'border border-border bg-surface text-body hover:bg-surface-subtle',
        tonal: 'bg-surface-subtle text-primary hover:bg-surface-selected',
        text: 'text-primary hover:bg-surface-subtle',
        destructive: 'bg-danger text-on-primary hover:bg-danger/90',
      },
      size: {
        md: 'h-input px-page',
        sm: 'h-touch px-md',
      },
      fullWidth: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', fullWidth: false },
  },
);

export interface ButtonProps
  extends
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    VariantProps<typeof buttonVariants> {
  children: ReactNode;
  icon?: LucideIcon;
  loading?: boolean;
}

export function Button({
  children,
  icon: Icon,
  loading = false,
  variant,
  size,
  fullWidth,
  className,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <Loader2 aria-hidden className="size-icon-md animate-spin" />
      ) : (
        Icon && <Icon aria-hidden className="size-icon-md" />
      )}
      {children}
    </button>
  );
}
