/**
 * WoundThumbnail (mirrors the app's WoundThumbnail): a check's photo at sm
 * (48px) or md (64px), with loading and missing states. The image URL is
 * passed in (a signed URL); alt text describes the check, e.g. its date.
 */
import { ImageOff } from 'lucide-react';
import Image from 'next/image';

import { cn } from '@/lib/cn';

export interface WoundThumbnailProps {
  src: string | null;
  alt: string;
  size?: 'sm' | 'md';
  loading?: boolean;
  className?: string;
}

export function WoundThumbnail({
  src,
  alt,
  size = 'md',
  loading = false,
  className,
}: WoundThumbnailProps) {
  const box = cn(
    'relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle',
    size === 'md' ? 'size-thumb-md' : 'size-thumb-sm',
    className,
  );
  if (loading)
    return <div aria-hidden data-testid="thumb-loading" className={cn(box, 'animate-pulse')} />;
  if (!src) {
    return (
      <div
        role="img"
        aria-label={`${alt} (no photo)`}
        className={cn(box, 'flex items-center justify-center text-secondary')}
      >
        <ImageOff aria-hidden className="size-icon-md" />
      </div>
    );
  }
  return (
    <div className={box}>
      <Image src={src} alt={alt} fill unoptimized sizes="64px" className="object-cover" />
    </div>
  );
}
