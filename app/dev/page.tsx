import { notFound, redirect } from 'next/navigation';

import { devToolsEnabled, GALLERY_PATH } from '@/lib/devTools';

/** /dev → the component gallery (dev only; 404 in production). */
export default function DevIndex() {
  if (!devToolsEnabled()) notFound();
  redirect(GALLERY_PATH);
}
