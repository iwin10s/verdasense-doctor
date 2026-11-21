'use client';

/**
 * ImageViewer: the zoomed check photo over a scrim (opened from
 * WoundImageFrame). Zoom in / out (100–200%) and reset. Zoom grows the image
 * box (not a transform), so every part of the photo can be scrolled to.
 * Escape or Close ends it and focus returns to the opener; when a zoom button
 * reaches its limit, focus moves to Reset so it stays in the dialog.
 */
import { Minus, Plus, X } from 'lucide-react';
import Image from 'next/image';
import { useId, useRef, useState } from 'react';

import { useModalFocus } from '@/components/ui/useModalFocus';
import { cn } from '@/lib/cn';

// Box size relative to the viewport area (Tailwind fractions: 3/2 = 150%).
const LEVELS = [
  { percent: 100, cls: 'h-full w-full' },
  { percent: 150, cls: 'h-3/2 w-3/2' },
  { percent: 200, cls: 'h-2/1 w-2/1' },
] as const;

export interface ImageViewerProps {
  open: boolean;
  src: string;
  alt: string;
  onClose: () => void;
}

const tool =
  'flex size-touch items-center justify-center rounded-lg border border-border bg-surface text-secondary hover:text-heading disabled:cursor-not-allowed disabled:opacity-50';

export function ImageViewer({ open, ...rest }: ImageViewerProps) {
  // Mounted only while open, so each opening starts at 100%.
  return open ? <ViewerBody {...rest} /> : null;
}

function ViewerBody({ src, alt, onClose }: Omit<ImageViewerProps, 'open'>) {
  const box = useRef<HTMLDivElement>(null);
  const reset = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [level, setLevel] = useState(0);
  useModalFocus(true, box, onClose);
  const current = LEVELS[level]!;
  const go = (next: number) => {
    setLevel(next);
    if (next === 0 || next === LEVELS.length - 1) reset.current?.focus();
  };
  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-none z-50 flex flex-col bg-scrim"
    >
      <div className="flex items-center justify-between gap-sm bg-surface px-page py-sm">
        <h2 id={titleId} className="truncate text-title-md text-heading">
          {alt}
        </h2>
        <div className="flex items-center gap-sm">
          <button
            type="button"
            aria-label="Zoom out"
            className={tool}
            disabled={level === 0}
            onClick={() => go(level - 1)}
          >
            <Minus aria-hidden className="size-icon-sm" />
          </button>
          <button
            ref={reset}
            type="button"
            aria-label="Reset zoom"
            onClick={() => setLevel(0)}
            className="min-w-touch text-center text-label-md text-body"
          >
            {current.percent}%
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            className={tool}
            disabled={level === LEVELS.length - 1}
            onClick={() => go(level + 1)}
          >
            <Plus aria-hidden className="size-icon-sm" />
          </button>
          <button type="button" aria-label="Close" className={tool} onClick={onClose}>
            <X aria-hidden className="size-icon-md" />
          </button>
        </div>
      </div>
      <div className="relative flex-1">
        <div data-testid="viewer-scroll" className="absolute inset-none overflow-auto">
          <div data-testid="viewer-image" className={cn('relative shrink-0', current.cls)}>
            <Image src={src} alt={alt} fill unoptimized sizes="100vw" className="object-contain" />
          </div>
        </div>
      </div>
    </div>
  );
}
