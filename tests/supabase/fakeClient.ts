/**
 * A mocked Supabase client for unit tests: every query records its chain of
 * calls and resolves through `respond(table, calls)`. No network.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { vi } from 'vitest';

export type Call = [method: string, ...args: unknown[]];
export interface Query {
  table: string;
  calls: Call[];
}
export type Respond = (q: Query) => { data: unknown; error: unknown };

const CHAIN = [
  'select',
  'eq',
  'not',
  'in',
  'order',
  'limit',
  'maybeSingle',
  'single',
  'insert',
  'update',
  'delete',
  'upsert',
];

export function fakeClient(respond: Respond, over: Record<string, unknown> = {}) {
  const queries: Query[] = [];
  const from = vi.fn((table: string) => {
    const q: Query = { table, calls: [] };
    queries.push(q);
    const builder: Record<string, unknown> = {};
    for (const m of CHAIN)
      builder[m] = (...args: unknown[]) => {
        q.calls.push([m, ...args]);
        return builder;
      };
    builder.then = (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) =>
      Promise.resolve()
        .then(() => respond(q))
        .then(ok, bad);
    return builder;
  });
  const channel = {
    handlers: [] as { filter: { table: string }; cb: (c: unknown) => void }[],
    on: vi.fn(function (this: unknown, _type: string, filter: { table: string }, cb: () => void) {
      channel.handlers.push({ filter, cb });
      return channel;
    }),
    subscribe: vi.fn(() => channel),
  };
  const client = {
    from,
    rpc: vi.fn(async () => ({ data: true, error: null })),
    auth: {
      getUser: vi.fn(async () => ({ data: { user: { id: 'u-doc' } }, error: null })),
      signInWithPassword: vi.fn(async () => ({ data: {}, error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ data: {}, error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    storage: {
      from: vi.fn(() => ({
        createSignedUrls: vi.fn(async (paths: string[]) => ({
          data: paths.map((path) => ({
            path,
            signedUrl: `https://signed.example.test/${path}`,
            error: null,
          })),
          error: null,
        })),
      })),
    },
    functions: { invoke: vi.fn(async () => ({ data: { events: [] }, error: null })) },
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(async () => 'ok'),
    ...over,
  };
  return { client: client as unknown as SupabaseClient, raw: client, queries, channel };
}

export const callsOf = (q: Query | undefined, method: string) =>
  (q?.calls ?? []).filter((c) => c[0] === method).map((c) => c.slice(1));
