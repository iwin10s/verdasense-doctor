'use client';

/**
 * Toast and ToastProvider: the notice for live updates (architecture §2.9:
 * data updates in place; a Toast announces it, with an optional "View").
 * Toasts float top-right over the page (never pushing content), are announced
 * through one polite live region, and close after `duration` ms (paused while
 * hovered or focused, so the action stays reachable) or with the close button.
 * Tones success, info, error; each has its own icon.
 */
import { AlertCircle, CheckCircle2, Info, type LucideIcon, X } from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { cn } from '@/lib/cn';

type Tone = 'success' | 'info' | 'error';

export interface ToastOptions {
  message: string;
  tone?: Tone;
  action?: { label: string; onClick: () => void };
  /** ms; default 6000. */
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: number;
}

const TONE: Record<Tone, { icon: LucideIcon; iconClass: string }> = {
  success: { icon: CheckCircle2, iconClass: 'text-success' },
  info: { icon: Info, iconClass: 'text-primary' },
  error: { icon: AlertCircle, iconClass: 'text-danger' },
};

const ToastContext = createContext<((t: ToastOptions) => void) | null>(null);

export function useToast(): (t: ToastOptions) => void {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside <ToastProvider>');
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const next = useRef(1);
  const dismiss = useCallback(
    (id: number) => setItems((all) => all.filter((t) => t.id !== id)),
    [],
  );
  const show = useCallback((t: ToastOptions) => {
    const id = next.current++;
    setItems((all) => [...all, { ...t, id }]);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        className="pointer-events-none fixed top-xl right-xl z-50 flex w-panel max-w-full flex-col gap-sm"
      >
        {items.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const tone = TONE[toast.tone ?? 'info'];
  const Icon = tone.icon;
  const [paused, setPaused] = useState(false);
  // Time left survives pauses; the timer starts once per toast (onDismiss is stable).
  const remaining = useRef(toast.duration ?? 6000);
  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => onDismiss(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - startedAt;
    };
  }, [paused, onDismiss, toast.id]);
  return (
    <div
      data-testid="toast"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto flex items-start gap-sm rounded-lg border border-border bg-surface p-smd"
    >
      <Icon aria-hidden className={cn('mt-2xs size-icon-md shrink-0', tone.iconClass)} />
      <p className="min-w-none flex-1 text-body-sm text-body">{toast.message}</p>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action?.onClick();
            onDismiss(toast.id);
          }}
          className="shrink-0 rounded-md px-xs text-label-md text-primary hover:underline"
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 rounded-md text-secondary hover:text-heading"
      >
        <X aria-hidden className="size-icon-sm" />
      </button>
    </div>
  );
}
