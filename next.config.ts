import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

/**
 * Dev-only routes (the gallery, /dev/auth) are files named `page.dev.tsx`.
 * Only the dev server treats `dev.tsx` as a page extension, so production
 * builds don't compile, list or serve them (architecture §8).
 */
export const DEV_PAGE_EXTENSIONS = ['dev.tsx', 'tsx', 'ts'];
export const PROD_PAGE_EXTENSIONS = ['tsx', 'ts'];

export default function nextConfig(phase: string): NextConfig {
  return {
    reactStrictMode: true,
    poweredByHeader: false,
    pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? DEV_PAGE_EXTENSIONS : PROD_PAGE_EXTENSIONS,
    // Lets sandboxed or e2e runs use their own build folder instead of the
    // owner's .next (a sandboxed Turbopack run can leave a failed task in the
    // cache). Default .next.
    distDir: process.env.NEXT_DIST_DIR || '.next',
  };
}
