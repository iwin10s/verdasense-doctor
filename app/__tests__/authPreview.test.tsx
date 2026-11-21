import { render, screen } from '@testing-library/react';

import AuthPreview from '@/app/dev/auth/page.dev';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

afterEach(() => vi.unstubAllEnvs());

const page = async (state?: string) =>
  render(await AuthPreview({ searchParams: Promise.resolve({ state }) }));

describe('/dev/auth preview', () => {
  it.each([
    ['sign-in', 'Sign in'],
    ['error', 'Incorrect email or password'],
    ['reset', 'Reset password'],
    ['link-sent', 'Check your email'],
  ])('%s', async (state, text) => {
    vi.stubEnv('NODE_ENV', 'development');
    await page(state);
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: state })).toHaveAttribute('aria-current', 'page');
  });
  it('unknown state falls back to sign-in', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    await page('nope');
    expect(screen.getByRole('link', { name: 'sign-in' })).toHaveAttribute('aria-current', 'page');
  });
  it('404 in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(page()).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
