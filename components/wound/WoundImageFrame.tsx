'use client';

/**
 * WoundImageFrame (Stitch Patient Detail): the selected check's photo in a
 * 16:10 frame, with view chips (Photo / Outline / Tissue map) over its top-left
 * corner and a zoom button bottom-right. Each view is an image URL (the photo,
 * or the photo with the AI outline / tissue map drawn on it); a view without an
 * image is shown disabled (no AI outline, or no tissue result). States: loading, missing, error (the image failed to
 * load, e.g. an expired signed URL). The chosen view is the caller's.
 */
import { ImageOff, ZoomIn } from 'lucide-react';
import Image from 'next/image';
import { type KeyboardEvent, useRef, useState } from 'react';

import { rovingIndex } from '@/components/ui/roving';
import { cn } from '@/lib/cn';

export type ImageView = 'photo' | 'outline' | 'tissueMap';

export const IMAGE_VIEW_LABELS: Record<ImageView, string> = {
  photo: 'Photo',
  outline: 'Outline',
  tissueMap: 'Tissue map',
};

export interface WoundImageFrameProps {
  images: Partial<Record<ImageView, string | null>>;
  view: ImageView;
  onViewChange: (view: ImageView) => void;
  /** Describes the check, e.g. "Check photo, 14 Oct 2026". */
  alt: string;
  onZoom?: () => void;
  loading?: boolean;
}

const ORDER: readonly ImageView[] = ['photo', 'outline', 'tissueMap'];

function Placeholder({ label, text }: { label: string; text: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="flex size-full flex-col items-center justify-center gap-sm text-secondary"
    >
      <ImageOff aria-hidden className="size-icon-md" />
      <span className="text-body-sm">{text}</span>
    </div>
  );
}

export function WoundImageFrame({
  images,
  view,
  onViewChange,
  alt,
  onZoom,
  loading = false,
}: WoundImageFrameProps) {
  const available = ORDER.filter((v) => images[v]);
  const src = images[view] ?? null;
  // Remember which URL failed, so a new URL (or view) is tried again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = src !== null && failedSrc === src;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const checkedIndex = Math.max(0, available.indexOf(view));

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const target = rovingIndex(e.key, index, available.length, true);
    if (target === null) return;
    e.preventDefault();
    onViewChange(available[target]!);
    refs.current[target]?.focus();
  };

  return (
    <div className="relative aspect-frame w-full overflow-hidden bg-surface-subtle">
      {loading ? (
        <div
          aria-hidden
          data-testid="frame-loading"
          className="size-full animate-pulse bg-surface-subtle"
        />
      ) : !src ? (
        <Placeholder label={`${alt} (no photo)`} text="Photo unavailable" />
      ) : failed ? (
        <Placeholder label={`${alt} (couldn't load)`} text="Photo couldn't load" />
      ) : (
        <Image
          src={src}
          alt={`${alt} (${IMAGE_VIEW_LABELS[view]})`}
          fill
          unoptimized
          sizes="100vw"
          className="object-cover"
          onError={() => setFailedSrc(src)}
        />
      )}
      {images.photo && (
        <div
          role="radiogroup"
          aria-label="Image view"
          className="absolute top-md left-md flex items-center gap-xs rounded-lg border border-border bg-surface p-xs"
        >
          {ORDER.map((v) => {
            // Views without an image stay visible but disabled (Stitch "No Tissue Result").
            const i = available.indexOf(v);
            const enabled = i >= 0;
            return (
              <button
                key={v}
                ref={(el) => {
                  if (enabled) refs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={v === view}
                disabled={!enabled}
                tabIndex={enabled && i === checkedIndex ? 0 : -1}
                onClick={() => onViewChange(v)}
                onKeyDown={enabled ? (e) => onKeyDown(e, i) : undefined}
                className={cn(
                  'min-h-touch rounded-md px-smd text-label-md focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled',
                  v === view ? 'bg-primary text-on-primary' : 'text-secondary hover:text-heading',
                )}
              >
                {IMAGE_VIEW_LABELS[v]}
              </button>
            );
          })}
        </div>
      )}
      {onZoom && src && !failed && !loading && (
        <button
          type="button"
          aria-label="Zoom image"
          onClick={onZoom}
          className="absolute right-md bottom-md flex size-touch items-center justify-center rounded-lg border border-border bg-surface text-secondary hover:text-heading"
        >
          <ZoomIn aria-hidden className="size-icon-md" />
        </button>
      )}
    </div>
  );
}
