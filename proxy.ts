/**
 * Next.js proxy (formerly middleware; architecture §3 "session refresh +
 * route protection"). Active only with DATA_SOURCE=supabase: sample data
 * keeps its sample signed-in doctor, and a build without a data source
 * changes nothing. The check is written out so the bundler drops the
 * Supabase branch from other builds.
 */
import { type NextRequest, NextResponse } from 'next/server';

import { protectSession } from '@/data/server/proxySession';

export async function proxy(request: NextRequest) {
  if (process.env.DATA_SOURCE !== 'supabase') return NextResponse.next();
  return protectSession(request);
}

export const config = {
  // Everything except Next's assets, the logo and fonts.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|logo/|.*\\.(?:png|webp|svg|ico|ttf|woff2?)$).*)',
  ],
};
