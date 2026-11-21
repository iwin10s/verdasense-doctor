import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { GallerySections } from '@/app/dev/gallery/GallerySections';

export const metadata: Metadata = { title: 'Component gallery · VerdaSense Clinic (dev)' };

/** Dev-only component gallery (architecture §8). Never linked; 404 in production. */
export default function GalleryPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <main className="mx-auto flex max-w-content flex-col gap-2xl p-xl">
      <header>
        <p className="text-label-sm text-secondary uppercase">Dev only</p>
        <h1 className="text-headline-lg text-heading">Component gallery</h1>
      </header>
      <GallerySections />
    </main>
  );
}
