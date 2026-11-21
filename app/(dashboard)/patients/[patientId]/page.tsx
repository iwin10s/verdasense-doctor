import type { Metadata } from 'next';
import { Suspense } from 'react';

import { PatientDetailScreen } from '@/features/patient-detail/components/PatientDetailScreen';

export const metadata: Metadata = { title: 'Patient · VerdaSense Clinic' };

/** FR_WMO_01–05, FR_HEA_*, FR_REC_*: one patient's checks, progress and notes. */
export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  return (
    <Suspense>
      <PatientDetailScreen patientId={decodeURIComponent(patientId)} />
    </Suspense>
  );
}
