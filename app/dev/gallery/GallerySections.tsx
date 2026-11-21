'use client';

import { AuthSection } from '@/app/dev/gallery/sections/Auth';
import { FoundationsSection } from '@/app/dev/gallery/sections/Foundations';
import { NotesSection } from '@/app/dev/gallery/sections/Notes';
import { ProgressSection } from '@/app/dev/gallery/sections/Progress';
import { RecordsSection } from '@/app/dev/gallery/sections/Records';
import { ShellPatientsSection } from '@/app/dev/gallery/sections/ShellPatients';
import { ToastProvider } from '@/components';

export function GallerySections() {
  return (
    <ToastProvider>
      <FoundationsSection />
      <AuthSection />
      <ShellPatientsSection />
      <RecordsSection />
      <ProgressSection />
      <NotesSection />
    </ToastProvider>
  );
}
