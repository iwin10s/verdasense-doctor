'use client';

/**
 * SidePanel (mirrors AppSheet): a right-hand drawer over a scrim for the
 * patient profile and appointment detail. A modal dialog: Escape, the close
 * button and the scrim close it; focus moves into the panel on open and back
 * to where it was on close; Tab stays inside.
 */
import { X } from 'lucide-react';
import { type ReactNode, useId, useRef } from 'react';

import { useModalFocus } from '@/components/ui/useModalFocus';

export interface SidePanelProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function SidePanel({ open, title, onClose, children }: SidePanelProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useModalFocus(open, panel, onClose);

  if (!open) return null;
  return (
    <div className="fixed inset-none z-40 flex justify-end">
      <div
        aria-hidden
        data-testid="scrim"
        className="absolute inset-none bg-scrim"
        onClick={onClose}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-panel max-w-full flex-col border-l border-border bg-surface"
      >
        <div className="flex items-center justify-between gap-sm border-b border-border p-page">
          <h2 id={titleId} className="text-headline-sm text-heading">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-touch items-center justify-center rounded-lg text-secondary hover:bg-surface-subtle hover:text-heading"
          >
            <X aria-hidden className="size-icon-md" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-page">{children}</div>
      </div>
    </div>
  );
}
