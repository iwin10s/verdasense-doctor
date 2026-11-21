import Link from 'next/link';

import { devToolsEnabled, GALLERY_PATH } from '@/lib/devTools';

export default function Home() {
  return (
    <main className="flex flex-col gap-md p-xl">
      <h1 className="text-headline-md text-heading">VerdaSense Clinic</h1>
      {/* Dev only: not rendered in production builds. */}
      {devToolsEnabled() && (
        <p className="text-body-sm text-secondary">
          Dev:{' '}
          <Link href={GALLERY_PATH} className="text-primary underline">
            Component gallery ({GALLERY_PATH})
          </Link>
        </p>
      )}
    </main>
  );
}
