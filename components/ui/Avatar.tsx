/**
 * Avatar (mirrors AppAvatar): a photo, or initials on a tonal circle, or a
 * person icon when there are neither (or `icon`, e.g. a calendar icon for a
 * calendar-only appointment). Sizes sm (32px), md (40px), lg (48px).
 * Takes the initials ready-made (lib/format initialsOf); never derives them.
 */
import { cva, type VariantProps } from 'class-variance-authority';
import { type LucideIcon, User } from 'lucide-react';
import Image from 'next/image';

import { cn } from '@/lib/cn';

const avatarVariants = cva(
  'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-subtle font-semibold text-primary',
  {
    variants: {
      size: {
        sm: 'size-avatar-sm text-label-md',
        md: 'size-avatar-md text-label-md',
        lg: 'size-avatar-lg text-title-md',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  /** Accessible name, e.g. the person's name. */
  label: string;
  initials?: string | null;
  photoUrl?: string | null;
  /** Shown instead of the person icon when there's no photo or initials. */
  icon?: LucideIcon;
  className?: string;
}

export function Avatar({
  label,
  initials,
  photoUrl,
  icon: Icon = User,
  size,
  className,
}: AvatarProps) {
  return (
    <span role="img" aria-label={label} className={cn(avatarVariants({ size }), className)}>
      {photoUrl ? (
        // Signed storage URLs change per load, so they skip the image optimiser.
        <Image src={photoUrl} alt="" fill unoptimized sizes="48px" className="object-cover" />
      ) : initials ? (
        <span aria-hidden>{initials}</span>
      ) : (
        <Icon aria-hidden className="size-icon-md text-secondary" />
      )}
    </span>
  );
}
