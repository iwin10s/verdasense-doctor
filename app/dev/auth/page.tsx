import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { AuthSample } from '@/app/dev/AuthSamples';
import { AUTH_STATES, type AuthState } from '@/app/dev/authStates';
import { devToolsEnabled } from '@/lib/devTools';

export const metadata: Metadata = { title: 'Auth preview · VerdaSense Clinic (dev)' };

/**
 * Dev-only full-page preview of the auth card (/dev/auth?state=sign-in |
 * error | reset | link-sent), centred on the tint as the (auth) route will
 * be. For layout checks at 1280 / 1024px before the real screens exist.
 */
export default async function AuthPreview({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (!devToolsEnabled()) notFound();
  const { state } = await searchParams;
  const current: AuthState = AUTH_STATES.find((s) => s === state) ?? 'sign-in';
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-lg bg-canvas p-md">
      <AuthSample state={current} />
      <nav aria-label="Auth states" className="flex gap-md text-body-sm">
        {AUTH_STATES.map((s) => (
          <Link
            key={s}
            href={`/dev/auth?state=${s}`}
            aria-current={s === current ? 'page' : undefined}
            className="text-primary underline"
          >
            {s}
          </Link>
        ))}
      </nav>
    </main>
  );
}
