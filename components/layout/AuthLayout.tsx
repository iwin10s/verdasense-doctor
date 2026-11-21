/**
 * AuthLayout: the sign-in card for every auth state (sign-in, error, reset,
 * link sent; Stitch "Clinician Sign-in", "Clinician Password Reset",
 * "Password Reset – Link Sent"). From lg (1024px) up the card is 896px wide
 * and the owner's illustration (public/brand/auth-illustration.webp, from the
 * PNG beside it) fills it: artwork on the left, the form on its white right
 * side. Below lg the illustration is hidden and the card narrows to one
 * column on the page's tint. Decorative image: alt="" inside aria-hidden.
 * Renders the card only: the (auth) route layout owns the page's <main>,
 * the canvas (tint) background and the full-height centring.
 */
import Image from 'next/image';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import authIllustration from '@/public/brand/auth-illustration.webp';

export interface AuthLayoutProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function AuthLayout({ title, description, children, className }: AuthLayoutProps) {
  return (
    <div
      className={cn(
        'relative grid w-full max-w-dialog grid-cols-1 overflow-hidden rounded-lg border border-border bg-surface lg:min-h-auth-min lg:max-w-auth-card lg:grid-cols-2',
        className,
      )}
    >
      <div
        aria-hidden
        data-testid="auth-illustration"
        className="absolute inset-none hidden lg:block"
      >
        {/* preload = Next 16's name for the deprecated `priority` (above the fold). */}
        <Image
          src={authIllustration}
          alt=""
          fill
          preload
          sizes="896px"
          className="object-cover object-left"
        />
      </div>
      <div className="relative flex flex-col justify-center p-xl lg:col-start-2 lg:p-2xl">
        <div className="mb-xl">
          <p className="text-headline-md font-bold text-heading">VerdaSense Clinic</p>
          <p className="text-body-sm text-secondary">Clinician portal</p>
        </div>
        {(title || description) && (
          <div className="mb-lg">
            {title && <h1 className="text-headline-sm text-heading">{title}</h1>}
            {description && <p className="mt-xs text-body-sm text-secondary">{description}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
