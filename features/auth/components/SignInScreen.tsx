'use client';

/**
 * Sign-in (FR_DAU_01–03; Stitch "Clinician Sign-in" and its error state, in
 * the owner's AuthLayout, plan §3 decision 31). Wrong password and unknown
 * email both show "Incorrect email or password" under the password field.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthLayout, Button, InfoBanner, TextField } from '@/components';
import { DataError } from '@/data/types';
import { authCopy } from '@/features/auth/copy';
import { signIn } from '@/features/auth/queries';

const copy = authCopy.signIn;

const schema = z.object({
  email: z.string().trim().min(1, copy.emailRequired).pipe(z.email(copy.emailInvalid)),
  password: z.string().min(1, copy.passwordRequired),
});
type Values = z.input<typeof schema>;

export function SignInScreen() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = (e: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(async ({ email, password }) => {
      setFailed(false);
      try {
        await signIn(email, password);
        router.push('/patients'); // FR_DAU_02
      } catch (error) {
        if (error instanceof DataError && error.kind === 'InvalidCredentials')
          form.setError('password', { message: copy.incorrect });
        else setFailed(true);
      }
    })(e);

  return (
    <AuthLayout>
      <form
        onSubmit={onSubmit}
        noValidate
        aria-label={copy.formLabel}
        className="flex flex-col gap-md"
      >
        <TextField
          label={copy.email}
          kind="email"
          icon={Mail}
          autoComplete="email"
          placeholder={copy.emailPlaceholder}
          error={errors.email?.message ?? null}
          {...form.register('email')}
        />
        <div className="flex flex-col gap-xs">
          {/* Label and "Forgot password?" on one row (Stitch); the field keeps its own label for screen readers. */}
          <div className="flex items-center justify-between gap-sm">
            <span aria-hidden className="text-label-md text-heading">
              {copy.password}
            </span>
            <Link href="/reset-password" className="text-label-md text-primary hover:underline">
              {copy.forgot}
            </Link>
          </div>
          <TextField
            label={copy.password}
            hideLabel
            kind="password"
            icon={Lock}
            autoComplete="current-password"
            placeholder={copy.passwordPlaceholder}
            error={errors.password?.message ?? null}
            {...form.register('password')}
          />
        </div>
        {failed && <InfoBanner tone="danger">{copy.failed}</InfoBanner>}
        <Button type="submit" fullWidth loading={isSubmitting}>
          {copy.submit}
        </Button>
      </form>
    </AuthLayout>
  );
}
