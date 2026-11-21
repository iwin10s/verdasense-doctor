import dynamic from 'next/dynamic';
import { type ReactNode, Suspense } from 'react';

import { DashboardShell } from '@/features/shell/DashboardShell';

// Dev only: the check is written out so the bundler drops the sample tools
// (and their import) from any build without DATA_SOURCE=sample.
const SampleTools =
  process.env.DATA_SOURCE === 'sample'
    ? dynamic(() =>
        import('@/features/sample-tools/components/SampleTools').then((m) => m.SampleTools),
      )
    : null;

/**
 * Signed-in screens: sidebar + top bar. Route protection arrives with
 * Supabase Auth (stage 6). Sample tools render only with DATA_SOURCE=sample.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <DashboardShell>{children}</DashboardShell>
      {SampleTools && (
        <Suspense>
          <SampleTools />
        </Suspense>
      )}
    </>
  );
}
