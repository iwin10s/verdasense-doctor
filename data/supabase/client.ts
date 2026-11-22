/**
 * The browser Supabase client (architecture §2.10): the project URL and the
 * PUBLISHABLE key only. The secret key never appears in this repo or in
 * Vercel. `@supabase/ssr` keeps the session in cookies, so proxy.ts can
 * refresh it and protect the dashboard routes.
 */
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

import { DataError } from '@/data/types';

let client: SupabaseClient | null = null;

export function browserClient(): SupabaseClient {
  // Written out so Next inlines the NEXT_PUBLIC_ values at build time.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new DataError(
      'Unexpected',
      'NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are not set (.env.example).',
    );
  }
  client ??= createBrowserClient(url, key);
  return client;
}
