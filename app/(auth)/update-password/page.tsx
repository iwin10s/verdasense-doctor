import type { Metadata } from 'next';
import { Suspense } from 'react';

import { UpdatePasswordScreen } from '@/features/auth/components/UpdatePasswordScreen';

export const metadata: Metadata = { title: 'Set a new password · VerdaSense Clinic' };

/** FR_DAU_04: the reset email's link lands here. */
export default function UpdatePasswordPage() {
  return (
    // useSearchParams (the reset code) needs a Suspense boundary.
    <Suspense>
      <UpdatePasswordScreen />
    </Suspense>
  );
}
