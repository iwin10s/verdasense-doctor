'use client';

import { AuthSection } from '@/app/dev/gallery/sections/Auth';
import { FoundationsSection } from '@/app/dev/gallery/sections/Foundations';

export function GallerySections() {
  return (
    <>
      <FoundationsSection />
      <AuthSection />
    </>
  );
}
