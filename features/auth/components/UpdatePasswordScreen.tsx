'use client';

/**
 * Set a new password (FR_DAU_04, second half): where the reset email's link
 * lands. No Stitch screen exists; built from "Clinician Password Reset" in
 * the owner's AuthLayout (owner, 23 Nov 2026). States: checking the link →
 * form → updated, or an expired / used link.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CircleCheck, Lock, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthLayout, Button, InfoBanner, TextField } from '@/components';
import { authCopy } from '@/features/auth/copy';
import { beginPasswordUpdate, updatePassword } from '@/features/auth/queries';

const copy = authCopy.update;
export const PASSWORD_MIN_LENGTH = 8;

const schema = z
  .object({
    password: z.string().min(1, copy.required).min(PASSWORD_MIN_LENGTH, copy.tooShort),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: copy.mismatch });
type Values = z.input<typeof schema>;

type LinkState = 'checking' | 'ready' | 'expired' | 'done';

const backLink = 'inline-flex items-center gap-xs text-label-md text-primary hover:underline';
const primaryLink =
  'flex h-input w-full items-center justify-center rounded-lg bg-primary text-button text-on-primary hover:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function UpdatePasswordScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<LinkState>('checking');
  const [failed, setFailed] = useState(false);
  // A reset code works once: exchange it once, even when React runs the
  // effect twice (Strict Mode in development).
  const started = useRef<Promise<boolean> | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm: '' },
  });

  useEffect(() => {
    const linkError = params.get('error') ?? params.get('error_code');
    const code = params.get('code');
    started.current ??= linkError ? Promise.resolve(false) : beginPasswordUpdate(code);
    let active = true;
    void started.current.then((ok) => {
      if (!active) return;
      setState(ok ? 'ready' : 'expired');
      // Don't leave the one-time code in the address bar or history.
      if (ok && code) router.replace('/update-password');
    });
    return () => {
      active = false;
    };
  }, [params, router]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(async ({ password }) => {
      setFailed(false);
      try {
        await updatePassword(password);
        setState('done');
      } catch {
        setFailed(true);
      }
    })(e);

  if (state === 'checking') {
    return (
      <AuthLayout>
        <p role="status" className="text-body-sm text-secondary">
          {copy.checking}
        </p>
      </AuthLayout>
    );
  }

  if (state === 'expired' || state === 'done') {
    const done = state === 'done';
    return (
      <AuthLayout>
        <div className="flex flex-col gap-lg">
          <div className="flex flex-col gap-sm">
            <span
              className={
                done
                  ? 'flex size-avatar-lg items-center justify-center rounded-full border border-success-border bg-success-bg text-success'
                  : 'flex size-avatar-lg items-center justify-center rounded-full border border-warning-border bg-warning-bg text-warning'
              }
            >
              {done ? (
                <CircleCheck aria-hidden className="size-icon-md" />
              ) : (
                <TriangleAlert aria-hidden className="size-icon-md" />
              )}
            </span>
            <h1 className="text-headline-sm text-heading">
              {done ? copy.doneTitle : copy.expiredTitle}
            </h1>
            <p className="text-body-sm text-body">{done ? copy.doneText : copy.expiredText}</p>
          </div>
          <Link href={done ? '/patients' : '/reset-password'} className={primaryLink}>
            {done ? copy.continue : copy.requestNew}
          </Link>
          {!done && (
            <p className="text-center">
              <Link href="/sign-in" className={backLink}>
                <ArrowLeft aria-hidden className="size-icon-sm" />
                {copy.back}
              </Link>
            </p>
          )}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={copy.title} description={copy.description}>
      <form onSubmit={onSubmit} noValidate aria-label={copy.title} className="flex flex-col gap-md">
        <TextField
          label={copy.password}
          kind="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder={copy.passwordPlaceholder}
          hint={copy.hint}
          error={form.formState.errors.password?.message ?? null}
          {...form.register('password')}
        />
        <TextField
          label={copy.confirm}
          kind="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder={copy.confirmPlaceholder}
          error={form.formState.errors.confirm?.message ?? null}
          {...form.register('confirm')}
        />
        {failed && <InfoBanner tone="danger">{copy.failed}</InfoBanner>}
        <Button type="submit" fullWidth loading={form.formState.isSubmitting}>
          {copy.submit}
        </Button>
        <p className="text-center">
          <Link href="/sign-in" className={backLink}>
            <ArrowLeft aria-hidden className="size-icon-sm" />
            {copy.back}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
