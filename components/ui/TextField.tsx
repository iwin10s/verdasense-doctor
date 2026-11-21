'use client';

/**
 * TextField (mirrors AppTextField): label above, 48px input, optional leading
 * icon and hint. Kinds: text/email (default), password (show/hide toggle) and
 * multiline (textarea with a character counter when maxLength is set). An
 * error replaces the hint with an icon + message and marks the field invalid.
 * Holds only the show/hide state; the value is the caller's.
 */
import { AlertCircle, Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { type InputHTMLAttributes, type TextareaHTMLAttributes, useId, useState } from 'react';

import { cn } from '@/lib/cn';

interface BaseProps {
  label: string;
  /** Keeps the label for screen readers only (a visible heading names the field). */
  hideLabel?: boolean;
  hint?: string;
  error?: string | null;
  icon?: LucideIcon;
  className?: string;
}

type InputProps = BaseProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & {
    kind?: 'text' | 'email' | 'password';
  };

type MultilineProps = BaseProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> & {
    kind: 'multiline';
  };

export type TextFieldProps = InputProps | MultilineProps;

const fieldBase =
  'w-full rounded-lg border bg-surface text-body-md text-body placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:bg-surface-subtle disabled:text-disabled';

export function TextField(props: TextFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const { label, hideLabel, hint, error, icon: Icon, className } = props;
  const own = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const describedBy = [props['aria-describedby'], own].filter(Boolean).join(' ') || undefined;
  const border = error
    ? 'border-danger focus:border-danger'
    : 'border-border-input focus:border-primary';

  let control;
  if (props.kind === 'multiline') {
    const {
      label: _l,
      hideLabel: _hl,
      hint: _h,
      error: _e,
      icon: _i,
      className: _c,
      kind: _k,
      maxLength,
      value,
      ...rest
    } = props;
    const count = typeof value === 'string' ? value.length : 0;
    control = (
      <>
        <textarea
          {...rest}
          id={id}
          value={value}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(fieldBase, border, 'min-h-textarea resize-y p-smd')}
        />
        {maxLength !== undefined && (
          <p className="text-right text-label-sm text-secondary">
            {count} / {maxLength}
          </p>
        )}
      </>
    );
  } else {
    const {
      label: _l,
      hideLabel: _hl,
      hint: _h,
      error: _e,
      icon: _i,
      className: _c,
      kind = 'text',
      ...rest
    } = props;
    const isPassword = kind === 'password';
    control = (
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-smd size-icon-sm -translate-y-1/2 text-secondary"
          />
        )}
        <input
          {...rest}
          id={id}
          type={isPassword ? (visible ? 'text' : 'password') : kind}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldBase,
            border,
            'h-input px-smd',
            Icon && 'pl-touch',
            isPassword && 'pr-touch',
          )}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute top-1/2 right-xs flex size-touch -translate-y-1/2 items-center justify-center rounded-md text-secondary hover:text-heading focus-visible:outline-2 focus-visible:outline-primary"
          >
            {visible ? (
              <EyeOff aria-hidden className="size-icon-md" />
            ) : (
              <Eye aria-hidden className="size-icon-md" />
            )}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-xs', className)}>
      <label htmlFor={id} className={cn('text-label-md text-heading', hideLabel && 'sr-only')}>
        {label}
      </label>
      {control}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-xs text-body-sm text-danger">
          <AlertCircle aria-hidden className="size-icon-sm shrink-0" />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-label-sm text-secondary">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
