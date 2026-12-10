import Home from '@/app/page';

const nav = vi.hoisted(() => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`);
  }),
}));
vi.mock('next/navigation', () => nav);

afterEach(() => vi.unstubAllEnvs());

// "/" has no page: the proxy redirects first with DATA_SOURCE=supabase
// (tests/supabase/proxySession.test.ts); this is the fallback for the rest.
describe('home "/"', () => {
  it('sample data (its doctor is signed in) → /patients', () => {
    vi.stubEnv('DATA_SOURCE', 'sample');
    expect(() => Home()).toThrow('NEXT_REDIRECT /patients');
  });
  it('no data source (no session) → /sign-in', () => {
    vi.stubEnv('DATA_SOURCE', '');
    expect(() => Home()).toThrow('NEXT_REDIRECT /sign-in');
  });
  it('supabase, if the proxy ever let "/" through → /sign-in', () => {
    vi.stubEnv('DATA_SOURCE', 'supabase');
    expect(() => Home()).toThrow('NEXT_REDIRECT /sign-in');
  });
});
