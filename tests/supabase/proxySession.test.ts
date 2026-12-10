import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  user: { id: 'u-doc' } as { id: string } | null,
  doctor: true as boolean,
  rpcError: null as unknown,
  signOut: vi.fn(async () => ({ error: null })),
}));
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: auth.user } }), signOut: auth.signOut },
    rpc: async () => ({ data: auth.doctor, error: auth.rpcError }),
  }),
}));

import { isDashboardPath, protectSession } from '@/data/server/proxySession';
import { proxy } from '@/proxy';

const req = (path: string) => new NextRequest(new URL(path, 'https://clinic.example.test'));
const env = { ...process.env };

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.example.test';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'publishable-placeholder';
  Object.assign(auth, { user: { id: 'u-doc' }, doctor: true, rpcError: null });
});
afterEach(() => {
  process.env = { ...env };
  vi.clearAllMocks();
});

const location = (r: Response) => r.headers.get('location');

describe('proxy session (architecture §2.10)', () => {
  it('dashboard paths', () => {
    expect(isDashboardPath('/patients')).toBe(true);
    expect(isDashboardPath('/patients/p-1')).toBe(true);
    expect(isDashboardPath('/appointments')).toBe(true);
    expect(isDashboardPath('/patientsX')).toBe(false);
    expect(isDashboardPath('/sign-in')).toBe(false);
  });

  it('an active doctor passes', async () => {
    const r = await protectSession(req('/patients'));
    expect(location(r)).toBeNull();
  });

  it('no session → /sign-in', async () => {
    auth.user = null;
    expect(location(await protectSession(req('/patients/p-1?tab=notes')))).toBe(
      'https://clinic.example.test/sign-in',
    );
  });

  it('signed in but not a doctor (or the check fails) → signed out, /sign-in', async () => {
    auth.doctor = false;
    expect(location(await protectSession(req('/appointments')))).toMatch(/\/sign-in$/);
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    auth.doctor = true;
    auth.rpcError = { code: '500' };
    expect(location(await protectSession(req('/appointments')))).toMatch(/\/sign-in$/);
  });

  it('"/": an active doctor → /patients, anyone else → /sign-in', async () => {
    expect(location(await protectSession(req('/?x=1')))).toBe(
      'https://clinic.example.test/patients',
    );
    auth.doctor = false;
    expect(location(await protectSession(req('/')))).toBe('https://clinic.example.test/sign-in');
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    auth.user = null;
    expect(location(await protectSession(req('/')))).toBe('https://clinic.example.test/sign-in');
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(location(await protectSession(req('/')))).toMatch(/\/sign-in$/);
  });

  it('proxy redirects "/" with DATA_SOURCE=supabase', async () => {
    process.env.DATA_SOURCE = 'supabase';
    expect(location(await proxy(req('/')))).toMatch(/\/patients$/);
    auth.user = null;
    expect(location(await proxy(req('/')))).toMatch(/\/sign-in$/);
  });

  it('sign-in and reset pages pass without a session', async () => {
    auth.user = null;
    expect(location(await protectSession(req('/sign-in')))).toBeNull();
    expect(location(await protectSession(req('/reset-password')))).toBeNull();
  });

  it('not configured: the dashboard is never shown', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(location(await protectSession(req('/patients')))).toMatch(/\/sign-in$/);
  });

  it('proxy does nothing unless DATA_SOURCE=supabase', async () => {
    auth.user = null;
    process.env.DATA_SOURCE = 'sample';
    expect(location(await proxy(req('/patients')))).toBeNull();
    delete process.env.DATA_SOURCE;
    expect(location(await proxy(req('/patients')))).toBeNull();
    process.env.DATA_SOURCE = 'supabase';
    expect(location(await proxy(req('/patients')))).toMatch(/\/sign-in$/);
  });
});
