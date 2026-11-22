import { existsSync } from 'node:fs';
import path from 'node:path';

import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants';

/**
 * Dev-only routes (the gallery, /dev/auth) are files named `page.dev.tsx`.
 * Only the dev server treats `dev.tsx` as a page extension, so production
 * builds don't compile, list or serve them (architecture §8).
 */
export const DEV_PAGE_EXTENSIONS = ['dev.tsx', 'tsx', 'ts'];
export const PROD_PAGE_EXTENSIONS = ['tsx', 'ts'];

/**
 * `DATA_SOURCE` picks the repositories (owner's batch, 22 Nov 2026: "Keep
 * DATA_SOURCE=sample as the default everywhere", "Don't switch the default
 * to supabase"):
 * - `sample`, or unset on the dev server → sample data;
 * - `supabase` → Supabase, only when named;
 * - unset in a production build → none (not connected: every call fails).
 * A production build with `sample` fails (architecture §2.2).
 */
export const dataSourceOf = (env: NodeJS.ProcessEnv, phase: string) =>
  env.DATA_SOURCE === 'sample'
    ? 'sample'
    : env.DATA_SOURCE === 'supabase'
      ? 'supabase'
      : env.DATA_SOURCE === undefined && phase === PHASE_DEVELOPMENT_SERVER
        ? 'sample'
        : 'none';

export default function nextConfig(phase: string): NextConfig {
  const dataSource = dataSourceOf(process.env, phase);
  // Sample data, the sample signed-in doctor and "Fire live event" must never
  // ship (architecture §2.2): a production build with DATA_SOURCE=sample fails.
  if (phase === PHASE_PRODUCTION_BUILD && dataSource === 'sample') {
    throw new Error(
      'DATA_SOURCE=sample is for development only; a production build must not use sample data.',
    );
  }
  return {
    reactStrictMode: true,
    poweredByHeader: false,
    pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? DEV_PAGE_EXTENSIONS : PROD_PAGE_EXTENSIONS,
    // Inlined into server and client code, so the sample branch is dead code
    // (and dropped) in any build that doesn't use it.
    // HAS_LOGO: public/logo/logo.webp exists (64px, made with Next's bundled
    // sharp from the owner's assets/brand/healingVision_icon.png, which is
    // kept out of public/ so it is never served). Checked when the
    // server or build starts, so add the file and restart `next dev`.
    env: {
      DATA_SOURCE: dataSource,
      HAS_LOGO: existsSync(path.join(process.cwd(), 'public/logo/logo.webp')) ? '1' : '0',
    },
    // Lets sandboxed or e2e runs use their own build folder instead of the
    // owner's .next (a sandboxed Turbopack run can leave a failed task in the
    // cache). Default .next.
    distDir: process.env.NEXT_DIST_DIR || '.next',
  };
}
