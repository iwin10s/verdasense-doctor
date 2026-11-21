import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { GallerySections } from '@/app/dev/gallery/GallerySections';
import { devToolsEnabled } from '@/lib/devTools';

export const metadata: Metadata = { title: 'Component gallery · VerdaSense Clinic (dev)' };

/**
 * Dev-only component gallery (architecture §8) at /dev/gallery. Works in
 * `npm run dev` with no setup; 404 in production. Linked only from the
 * dev-only line on the home page, never from the dashboard.
 */
export default function GalleryPage() {
  if (!devToolsEnabled()) notFound();
  return (
    <main className="mx-auto flex max-w-content flex-col gap-2xl px-md py-xl">
      <header>
        <p className="text-label-sm text-secondary uppercase">Dev only</p>
        <h1 className="text-headline-lg text-heading">Component gallery</h1>
      </header>
      <GallerySections />
    </main>
  );
}
