'use client';

/**
 * Dialog (mirrors the app's AppDialog): a modal for confirm and info.
 * Tones: standard (left-aligned), success (centred, check mark), destructive
 * (danger icon tile; pair it with a destructive Button whose label names the
 * action). role="alertdialog" for destructive, "dialog" otherwise. Focus
 * moves in and is trapped (useModalFocus); Escape, the close button and the
 * scrim close it unless `dismissible` is false (e.g. while saving).
 */
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { type ReactNode, useId, useRef } from 'react';

import { useModalFocus } from '@/components/ui/useModalFocus';
import { cn } from '@/lib/cn';

export interface DialogProps {
  open: boolean;
  title: string;
  message?: string;
  children?: ReactNode;
  tone?: 'standard' | 'success' | 'destructive';
  /** The main button (e.g. a destructive Button); placed last. */
  primaryAction?: ReactNode;
  /** Usually "Cancel"; placed before the primary action. */
  secondaryAction?: ReactNode;
  onClose: () => void;
  dismissible?: boolean;
  showClose?: boolean;
}

const noop = () => {};

export function Dialog({
  open,
  title,
  message,
  children,
  tone = 'standard',
  primaryAction,
  secondaryAction,
  onClose,
  dismissible = true,
  showClose = true,
}: DialogProps) {
  const titleId = useId();
  const messageId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useModalFocus(open, panel, dismissible ? onClose : noop);
  if (!open) return null;
  const centred = tone === 'success';
  return (
    <div className="fixed inset-none z-50 flex items-center justify-center p-md">
      <div
        aria-hidden
        data-testid="dialog-scrim"
        className="absolute inset-none bg-scrim"
        onClick={dismissible ? onClose : undefined}
      />
      <div
        ref={panel}
        role={tone === 'destructive' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'relative flex w-dialog max-w-full flex-col gap-md rounded-lg border border-border bg-surface p-lg',
          centred && 'items-center text-center',
        )}
      >
        {showClose && dismissible && (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute top-sm right-sm flex size-touch items-center justify-center rounded-lg text-secondary hover:bg-surface-subtle hover:text-heading"
          >
            <X aria-hidden className="size-icon-md" />
          </button>
        )}
        {tone === 'success' && (
          <span
            aria-hidden
            className="flex size-avatar-lg items-center justify-center rounded-full bg-success-bg text-success"
          >
            <CheckCircle2 className="size-icon-md" />
          </span>
        )}
        {tone === 'destructive' && (
          <span
            aria-hidden
            className="flex size-avatar-md items-center justify-center rounded-lg bg-danger-bg text-danger"
          >
            <AlertTriangle className="size-icon-md" />
          </span>
        )}
        <h2
          id={titleId}
          className={cn(
            'text-headline-sm text-heading',
            showClose && dismissible && !centred && 'pr-xl',
          )}
        >
          {title}
        </h2>
        {message && (
          <p id={messageId} className="text-body-sm text-body">
            {message}
          </p>
        )}
        {children}
        {(primaryAction || secondaryAction) && (
          <div className={cn('flex gap-sm', centred ? 'w-full flex-col' : 'justify-end')}>
            {secondaryAction}
            {primaryAction}
          </div>
        )}
      </div>
    </div>
  );
}
