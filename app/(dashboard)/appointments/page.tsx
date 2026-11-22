import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AppointmentsScreen } from '@/features/appointments/components/AppointmentsScreen';

export const metadata: Metadata = { title: 'Appointments · VerdaSense Clinic' };

/** FR_DAP_01–05: the clinic's appointments, Upcoming / Past (?view=past). */
export default function AppointmentsPage() {
  return (
    <Suspense>
      <AppointmentsScreen />
    </Suspense>
  );
}
