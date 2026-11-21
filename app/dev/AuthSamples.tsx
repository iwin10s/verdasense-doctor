'use client';

/**
 * The four auth states as dev samples (gallery and /dev/auth preview):
 * sign-in, sign-in error, reset password, link sent. Neutral demo copy only.
 */
import { Lock, Mail, MailCheck } from 'lucide-react';

import type { AuthState } from '@/app/dev/authStates';
import { AuthLayout, Button, StateView, TextField } from '@/components';

export function AuthSample({ state }: { state: AuthState }) {
  if (state === 'reset') {
    return (
      <AuthLayout title="Reset password" description="We'll email you a reset link.">
        <div className="flex flex-col gap-md">
          <TextField
            label="Email address"
            kind="email"
            icon={Mail}
            placeholder="Enter your clinic email"
          />
          <Button fullWidth>Send link</Button>
        </div>
      </AuthLayout>
    );
  }
  if (state === 'link-sent') {
    return (
      <AuthLayout>
        <StateView
          kind="success"
          icon={MailCheck}
          title="Check your email"
          message="We sent a reset link to doctor.a@example.test."
        />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout>
      <form
        className="flex flex-col gap-md"
        aria-label="Sign in"
        onSubmit={(e) => e.preventDefault()}
      >
        <TextField
          label="Email address"
          kind="email"
          icon={Mail}
          placeholder="Enter your clinic email"
        />
        <TextField
          label="Password"
          kind="password"
          icon={Lock}
          placeholder="Enter your password"
          error={state === 'error' ? 'Incorrect email or password' : undefined}
          defaultValue={state === 'error' ? 'wrong-password' : undefined}
        />
        <Button type="submit" fullWidth>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
