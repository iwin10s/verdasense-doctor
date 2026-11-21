/**
 * AuthLayout: the two-column sign-in card (Stitch "Clinician Sign-in",
 * "Clinician Password Reset", "Password Reset – Link Sent"). Left: an
 * illustration slot (a plain primary panel until the brand illustration is
 * supplied). Right: product name, "Clinician portal", an optional page title
 * and description, then the form or message passed as children.
 * Renders the card only: the (auth) route layout owns the page's <main>,
 * the canvas background and the full-height centring.
 */
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface AuthLayoutProps {
  title?: string;
  description?: string;
  illustration?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function AuthLayout({
  title,
  description,
  illustration,
  children,
  className,
}: AuthLayoutProps) {
  return (
    <div
      className={cn(
        'grid w-full max-w-auth-card min-h-auth-min grid-cols-1 overflow-hidden rounded-lg border border-border bg-surface md:grid-cols-2',
        className,
      )}
    >
      <div aria-hidden className="hidden bg-primary md:block">
        {illustration}
      </div>
      <div className="flex flex-col justify-center p-xl md:p-2xl">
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
