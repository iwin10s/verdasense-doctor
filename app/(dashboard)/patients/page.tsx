import type { Metadata } from 'next';
import { Suspense } from 'react';

import { PatientsScreen } from '@/features/patients/components/PatientsScreen';

export const metadata: Metadata = { title: 'Patients · VerdaSense Clinic' };

/** FR_PAT_01, 02, 04: the clinic's patients, name search, empty and error states. */
export default function PatientsPage() {
  return (
    <Suspense>
      <PatientsScreen />
    </Suspense>
  );
}
