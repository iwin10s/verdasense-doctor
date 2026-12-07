import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createSampleStore, sampleRepositories } from '@/data/sample/repositories';
import { UpdatePasswordScreen } from '@/features/auth/components/UpdatePasswordScreen';
import { NOW } from '@/tests/fixtures/scenarios';

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() },
  params: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => nav.router,
  usePathname: () => '/update-password',
  useSearchParams: () => nav.params,
}));
const repo = vi.hoisted(() => ({
  begin: vi.fn<(code: string | null) => Promise<boolean>>(),
  update: vi.fn<(password: string) => Promise<void>>(),
}));
vi.mock('@/data/source', () => ({
  repositories: async () => {
    const repos = sampleRepositories(createSampleStore(NOW, { latencyMs: 0 }));
    return {
      ...repos,
      session: { ...repos.session, beginPasswordUpdate: repo.begin, updatePassword: repo.update },
    };
  },
}));

beforeEach(() => {
  nav.params = new URLSearchParams('code=one-time-code');
  repo.begin.mockResolvedValue(true);
  repo.update.mockResolvedValue();
});
afterEach(() => vi.clearAllMocks());

const newPassword = () => screen.getByLabelText('New password');
const confirm = () => screen.getByLabelText('Confirm new password');
const save = () => screen.getByRole('button', { name: 'Save password' });

describe('Set a new password (/update-password, FR_DAU_04)', () => {
  it('exchanges the code once, then removes it from the address bar', async () => {
    render(<UpdatePasswordScreen />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking your reset link…');
    expect(await screen.findByRole('heading', { name: 'Set a new password' })).toBeInTheDocument();
    expect(repo.begin).toHaveBeenCalledTimes(1);
    expect(repo.begin).toHaveBeenCalledWith('one-time-code');
    expect(nav.router.replace).toHaveBeenCalledWith('/update-password');
  });

  it('validates: required, at least 8 characters, both the same', async () => {
    render(<UpdatePasswordScreen />);
    await screen.findByRole('heading', { name: 'Set a new password' });
    await userEvent.click(save());
    expect(await screen.findByText('Enter a new password.')).toBeInTheDocument();
    await userEvent.type(newPassword(), 'short');
    await userEvent.click(save());
    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument();
    await userEvent.clear(newPassword());
    await userEvent.type(newPassword(), 'long-enough-1');
    await userEvent.type(confirm(), 'long-enough-2');
    await userEvent.click(save());
    expect(await screen.findByText("The passwords don't match.")).toBeInTheDocument();
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('saves the new password, then offers Continue to the dashboard', async () => {
    render(<UpdatePasswordScreen />);
    await screen.findByRole('heading', { name: 'Set a new password' });
    await userEvent.type(newPassword(), 'long-enough-1');
    await userEvent.type(confirm(), 'long-enough-1');
    await userEvent.click(save());
    expect(await screen.findByRole('heading', { name: 'Password updated' })).toBeInTheDocument();
    expect(repo.update).toHaveBeenCalledWith('long-enough-1');
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '/patients');
  });

  it('a failed save keeps the form with the failure banner', async () => {
    repo.update.mockRejectedValueOnce(new Error('x'));
    render(<UpdatePasswordScreen />);
    await screen.findByRole('heading', { name: 'Set a new password' });
    await userEvent.type(newPassword(), 'long-enough-1');
    await userEvent.type(confirm(), 'long-enough-1');
    await userEvent.click(save());
    expect(
      await screen.findByText("Couldn't save the password. Check your connection and try again."),
    ).toBeInTheDocument();
    expect(newPassword()).toHaveValue('long-enough-1');
  });

  it.each([
    ['an expired or used code', 'code=old', false],
    ['an error from the email link', 'error=access_denied&error_code=otp_expired', true],
  ])('%s: "This link has expired" with Send a new link', async (_, query, skipsExchange) => {
    nav.params = new URLSearchParams(query);
    repo.begin.mockResolvedValue(false);
    render(<UpdatePasswordScreen />);
    expect(
      await screen.findByRole('heading', { name: 'This link has expired' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Send a new link' })).toHaveAttribute(
      'href',
      '/reset-password',
    );
    expect(repo.begin).toHaveBeenCalledTimes(skipsExchange ? 0 : 1);
    await waitFor(() => expect(nav.router.replace).not.toHaveBeenCalled());
  });
});
