import type { Metadata } from 'next';

import { ResetPasswordScreen } from '@/features/auth/components/ResetPasswordScreen';

export const metadata: Metadata = { title: 'Reset password · VerdaSense Clinic' };

/** FR_DAU_04. */
export default function ResetPasswordPage() {
  return <ResetPasswordScreen />;
}
