'use client';

import { Lock, Mail } from 'lucide-react';
import { useState } from 'react';

import { AuthSample } from '@/app/dev/AuthSamples';
import { AUTH_STATES } from '@/app/dev/authStates';
import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import { TextField } from '@/components';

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
        {AUTH_STATES.map((state) => (
          <div
            key={state}
            className="flex w-full flex-col items-center gap-sm rounded-lg bg-canvas py-lg"
          >
            <p className="text-label-sm text-secondary uppercase">{state}</p>
            <AuthSample state={state} />
          </div>
        ))}
      </GalleryBlock>
    </GalleryGroup>
  );
}
