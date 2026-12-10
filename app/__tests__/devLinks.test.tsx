import GalleryPage from '@/app/dev/gallery/page.dev';
import DevIndex from '@/app/dev/page.dev';
import Home from '@/app/page';

const nav = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
  redirect: vi.fn((to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`);
  }),
}));
vi.mock('next/navigation', () => nav);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('dev gallery access', () => {
  it('home has no page in any mode: it redirects (no gallery link to render)', () => {
    for (const mode of ['development', 'production'] as const) {
      vi.stubEnv('NODE_ENV', mode);
      expect(() => Home()).toThrow(/^NEXT_REDIRECT /);
    }
  });
  it('development: /dev redirects to the gallery and the gallery renders', () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(() => DevIndex()).toThrow('NEXT_REDIRECT /dev/gallery');
    expect(() => GalleryPage()).not.toThrow();
  });
  it('production: /dev and /dev/gallery are 404', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => DevIndex()).toThrow('NEXT_NOT_FOUND');
    expect(() => GalleryPage()).toThrow('NEXT_NOT_FOUND');
    expect(nav.redirect).not.toHaveBeenCalled();
  });
});
