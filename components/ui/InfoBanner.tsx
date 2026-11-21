/**
 * InfoBanner (mirrors the app's InfoBanner): a tinted strip with an icon,
 * optional title, message and optional action. Tones info, success,
 * warning, danger. Danger uses role="alert"; the others role="status".
 * Never used for live updates (those are Toasts, architecture §2.9).
 */
import { AlertCircle, AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type Tone = 'info' | 'success' | 'warning' | 'danger';

const TONES: Record<Tone, { box: string; icon: LucideIcon; iconClass: string }> = {
  info: { box: 'border-primary-border bg-surface-selected', icon: Info, iconClass: 'text-primary' },
  success: {
    box: 'border-success-border bg-success-bg',
    icon: CheckCircle2,
    iconClass: 'text-success',
  },
  warning: {
    box: 'border-warning-border bg-warning-bg',
    icon: AlertTriangle,
    iconClass: 'text-warning',
  },
  danger: { box: 'border-danger-border bg-danger-bg', icon: AlertCircle, iconClass: 'text-danger' },
};

export interface InfoBannerProps {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  action?: { label: string; onClick: () => void };
  className?: string;
}

export function InfoBanner({ tone = 'info', title, children, action, className }: InfoBannerProps) {
  const t = TONES[tone];
  const Icon = t.icon;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-sm rounded-lg border p-smd text-body-sm text-body',
        t.box,
        className,
      )}
    >
      <Icon aria-hidden className={cn('mt-2xs size-icon-md shrink-0', t.iconClass)} />
      <div className="min-w-none flex-1">
        {title && <p className="font-semibold text-heading">{title}</p>}
        <div>{children}</div>
      </div>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0 rounded-md px-sm text-label-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
