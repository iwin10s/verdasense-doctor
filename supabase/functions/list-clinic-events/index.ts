// Deno entry for list-clinic-events (plan §6 B). The logic and its tests
// live in handler.ts; this file only wires Supabase and Google.
// Deploy (owner, ask-first): `supabase functions deploy list-clinic-events`
// with "Verify JWT" on. Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
// GOOGLE_REFRESH_TOKEN, CLINIC_CALENDAR_ID (shared with book-slot);
// SUPABASE_URL and SUPABASE_ANON_KEY are provided by Supabase. No service
// role key: every database read runs as the caller, under RLS.
// index.ts is outside tsc/ESLint (Deno); before deploying run
//   deno check supabase/functions/list-clinic-events/index.ts
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

import { type Deps, handle } from './handler.ts';

const env = (name: string) => {
  const v = Deno.env.get(name);
  if (!v) throw new Error('Missing server configuration');
  return v;
};

const asCaller = (jwt: string) =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false },
  });

async function googleAccessToken(): Promise<string> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env('GOOGLE_CLIENT_ID'),
      client_secret: env('GOOGLE_CLIENT_SECRET'),
      refresh_token: env('GOOGLE_REFRESH_TOKEN'),
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('Failed to get Google access token');
  return data.access_token;
}

const deps: Deps = {
  async userIdFor(jwt) {
    const { data } = await asCaller(jwt).auth.getUser(jwt);
    return data.user?.id ?? null;
  },
  async isDoctor(jwt) {
    const { data, error } = await asCaller(jwt).rpc('is_doctor');
    if (error) throw error;
    return data === true;
  },
  async appointmentsFor(jwt, eventIds) {
    const { data, error } = await asCaller(jwt)
      .from('appointments')
      .select('id, status, google_event_id')
      // One `in` filter: a few hundred ids at most for one clinic's 90 days.
      .in('google_event_id', eventIds);
    if (error) throw error;
    return data ?? [];
  },
  async listEvents(params) {
    const token = await googleAccessToken();
    const url =
      `https://www.googleapis.com/calendar/v3/calendars/` +
      `${encodeURIComponent(env('CLINIC_CALENDAR_ID'))}/events?` +
      new URLSearchParams(params);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`events.list failed (${res.status})`);
    return await res.json();
  },
};

serve((req) => handle(req, deps));
