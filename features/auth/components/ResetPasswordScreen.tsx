'use client';

/**
 * Reset password and "link sent" (FR_DAU_04; Stitch "Clinician Password
 * Reset" and "Password Reset - Link Sent", in the owner's AuthLayout). The
 * link-sent message names the address typed, never whether it is a doctor's.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthLayout, Button, InfoBanner, TextField } from '@/components';
import { authCopy } from '@/features/auth/copy';
import { requestPasswordReset } from '@/features/auth/queries';

const copy = authCopy.reset;
const sent = authCopy.linkSent;

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, authCopy.signIn.emailRequired)
    .pipe(z.email(authCopy.signIn.emailInvalid)),
});
type Values = z.input<typeof schema>;

const backLink = 'inline-flex items-center gap-xs text-label-md text-primary hover:underline';

export function ResetPasswordScreen() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [resent, setResent] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const send = async (email: string) => {
    setFailed(false);
    try {
      await requestPasswordReset(email);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  };
  const onSubmit = (e: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(async ({ email }) => {
      if (await send(email)) setSentTo(email.trim());
    })(e);

  if (sentTo) {
    return (
      <AuthLayout>
        <div className="flex flex-col gap-lg">
          <div className="flex flex-col gap-sm">
            <span className="flex size-avatar-lg items-center justify-center rounded-full border border-success-border bg-success-bg text-success">
              <MailCheck aria-hidden className="size-icon-md" />
            </span>
            <h1 className="text-headline-sm text-heading">{sent.title}</h1>
            <p className="text-body-sm text-body">
              {sent.sentTo} <strong className="font-semibold text-heading">{sentTo}</strong>.
            </p>
            <p className="text-label-sm text-secondary">{sent.follow}</p>
          </div>
          <Link
            href="/sign-in"
            className="flex h-input w-full items-center justify-center rounded-lg bg-primary text-button text-on-primary hover:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {sent.back}
          </Link>
          <p className="text-center text-label-sm text-secondary">
            {sent.notReceived}{' '}
            <button
              type="button"
              className="font-semibold text-primary hover:underline"
              onClick={async () => setResent(await send(sentTo))}
            >
              {sent.resend}
            </button>
          </p>
          {resent && (
            <p role="status" className="text-center text-label-sm text-success">
              {sent.resent}
            </p>
          )}
          {failed && <InfoBanner tone="danger">{copy.failed}</InfoBanner>}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={copy.title} description={copy.description}>
      <form onSubmit={onSubmit} noValidate aria-label={copy.title} className="flex flex-col gap-md">
        <TextField
          label={authCopy.signIn.email}
          kind="email"
          icon={Mail}
          autoComplete="email"
          placeholder={authCopy.signIn.emailPlaceholder}
          hint={copy.hint}
          error={form.formState.errors.email?.message ?? null}
          {...form.register('email')}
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
