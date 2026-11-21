'use client';

import { Lock, Mail, MailCheck } from 'lucide-react';
import { useState } from 'react';

import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import { AuthLayout, Button, StateView, TextField } from '@/components';

export function AuthSection() {
  const [note, setNote] = useState('Continue daily foam dressing changes.');
  return (
    <GalleryGroup title="Auth">
      <GalleryBlock name="TextField">
        <div className="flex w-dialog flex-col gap-md">
          <TextField
            label="Email address"
            kind="email"
            icon={Mail}
            placeholder="Enter your clinic email"
          />
          <TextField
            label="Email address"
            kind="email"
            icon={Mail}
            hint="Use the email your clinic gave you."
          />
          <TextField
            label="Password"
            kind="password"
            icon={Lock}
            placeholder="Enter your password"
          />
          <TextField
            label="Password"
            kind="password"
            icon={Lock}
            error="Incorrect email or password"
            defaultValue="wrong"
          />
          <TextField label="Disabled" disabled defaultValue="Read only" />
          <TextField
            label="Clinical note"
            kind="multiline"
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </GalleryBlock>
      <GalleryBlock name="AuthLayout">
        <div className="w-full overflow-hidden rounded-lg border border-border">
          <AuthLayout>
            <form
              className="flex flex-col gap-md"
              aria-label="Sign in"
              onSubmit={(e) => e.preventDefault()}
            >
              <TextField label="Email address" kind="email" icon={Mail} />
              <TextField label="Password" kind="password" icon={Lock} />
              <Button type="submit" fullWidth>
                Sign in
              </Button>
            </form>
          </AuthLayout>
        </div>
        <div className="w-full overflow-hidden rounded-lg border border-border">
          <AuthLayout title="Reset password" description="We'll email you a reset link.">
            <div className="flex flex-col gap-md">
              <TextField label="Email address" kind="email" icon={Mail} />
              <Button fullWidth>Send link</Button>
            </div>
          </AuthLayout>
        </div>
        <div className="w-full overflow-hidden rounded-lg border border-border">
          <AuthLayout>
            <StateView
              kind="success"
              icon={MailCheck}
              title="Check your email"
              message="We sent a reset link to doctor.a@example.test."
            />
          </AuthLayout>
        </div>
      </GalleryBlock>
    </GalleryGroup>
  );
}
