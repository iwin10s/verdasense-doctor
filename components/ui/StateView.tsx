/**
 * StateView (mirrors the app's StateView): the loading, empty, error and
 * success states of a list or page. Inline (inside a card) or page (fills the
 * content area). Error and empty take an optional action (e.g. Retry). Copy
 * comes from the caller; raw error text is never shown.
 */
import { AlertTriangle, CheckCircle2, Inbox, Loader2, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

type Kind = 'loading' | 'empty' | 'error' | 'success';

const KINDS: Record<Kind, { icon: LucideIcon; circle: string; spin?: boolean }> = {
  loading: { icon: Loader2, circle: 'bg-surface-subtle text-primary', spin: true },
  empty: { icon: Inbox, circle: 'bg-surface-subtle text-secondary' },
  error: { icon: AlertTriangle, circle: 'border border-warning-border bg-warning-bg text-warning' },
  success: {
    icon: CheckCircle2,
    circle: 'border border-success-border bg-success-bg text-success',
  },
};

export interface StateViewProps {
  kind: Kind;
  title: string;
  message?: string;
  icon?: LucideIcon;
  /** `text` for a quiet link-style action (e.g. "Clear search"); primary by default. */
  action?: { label: string; onClick: () => void; icon?: LucideIcon; variant?: 'primary' | 'text' };
  layout?: 'inline' | 'page';
  /** `lg`: a larger icon and more space, for a whole empty list (Stitch Patients). */
  size?: 'md' | 'lg';
  className?: string;
}

export function StateView({
  kind,
  title,
  message,
  icon,
  action,
  layout = 'inline',
  size = 'md',
  className,
}: StateViewProps) {
  const k = KINDS[kind];
  const Icon = icon ?? k.icon;
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      aria-busy={kind === 'loading' || undefined}
      className={cn(
        'flex flex-col items-center justify-center gap-sm px-md text-center',
        layout === 'page' ? 'min-h-panel py-2xl' : size === 'lg' ? 'py-3xl' : 'py-xl',
        className,
      )}
    >
      <span
        className={cn(
          'mb-xs flex items-center justify-center rounded-full',
          size === 'lg' ? 'size-thumb-md' : 'size-avatar-lg',
          k.circle,
        )}
      >
        <Icon
          aria-hidden
          className={cn(size === 'lg' ? 'size-icon-lg' : 'size-icon-md', k.spin && 'animate-spin')}
        />
      </span>
      <h2 className="text-headline-sm text-heading">{title}</h2>
      {message && <p className="max-w-dialog text-body-sm text-secondary">{message}</p>}
      {action && (
        <Button
          size="sm"
          variant={action.variant ?? 'primary'}
          icon={action.icon}
          onClick={action.onClick}
          className="mt-sm"
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}
