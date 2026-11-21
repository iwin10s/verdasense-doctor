import { render, screen } from '@testing-library/react';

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
  it('development: home links to /dev/gallery', () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<Home />);
    expect(screen.getByRole('link', { name: 'Component gallery (/dev/gallery)' })).toHaveAttribute(
      'href',
      '/dev/gallery',
    );
  });
  it('production: no link on the home page', () => {
    vi.stubEnv('NODE_ENV', 'production');
    render(<Home />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByText(/gallery/i)).toBeNull();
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
