import type { Metadata } from 'next';

import { SignInScreen } from '@/features/auth/components/SignInScreen';

export const metadata: Metadata = { title: 'Sign in · VerdaSense Clinic' };

/** FR_DAU_01–03. */
export default function SignInPage() {
  return <SignInScreen />;
}
