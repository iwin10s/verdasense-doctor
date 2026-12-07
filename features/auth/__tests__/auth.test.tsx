import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createSampleStore, sampleRepositories } from '@/data/sample/repositories';
import { SAMPLE_PASSWORD } from '@/data/sample/rows';
import { ResetPasswordScreen } from '@/features/auth/components/ResetPasswordScreen';
import { SignInScreen } from '@/features/auth/components/SignInScreen';
import { NOW } from '@/tests/fixtures/scenarios';

const nav = vi.hoisted(() => ({ router: { push: vi.fn(), replace: vi.fn() } }));
vi.mock('next/navigation', () => ({
  useRouter: () => nav.router,
  usePathname: () => '/sign-in',
  useSearchParams: () => new URLSearchParams(),
}));
const store = vi.hoisted(() => ({ current: null as ReturnType<typeof createSampleStore> | null }));
vi.mock('@/data/source', () => ({ repositories: async () => sampleRepositories(store.current!) }));

beforeEach(() => {
  store.current = createSampleStore(NOW, { latencyMs: 0 });
  window.history.replaceState(null, '', '/');
});
afterEach(() => vi.clearAllMocks());

const email = () => screen.getByRole('textbox', { name: 'Email address' });
const password = () => screen.getByLabelText('Password');

describe('Sign in (FR_DAU_01–03)', () => {
  it('the sample doctor signs in and lands on /patients; the session is that doctor', async () => {
    render(<SignInScreen />);
    await userEvent.type(email(), 'ben.doctor@example.test');
    await userEvent.type(password(), SAMPLE_PASSWORD);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/patients'));
    expect(store.current!.signedIn).toBe('d-ben');
  });
  it.each([
    ['wrong password', 'aria@example.test', 'not-it'],
    ['unknown email', 'nobody@example.test', SAMPLE_PASSWORD],
    ['a patient, not a doctor', 'aisyah@example.test', SAMPLE_PASSWORD],
  ])('%s: "Incorrect email or password" under the password field; no sign-in', async (_, e, p) => {
    render(<SignInScreen />);
    await userEvent.type(email(), e);
    await userEvent.type(password(), p);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Incorrect email or password')).toBeInTheDocument();
    expect(password()).toHaveAttribute('aria-invalid', 'true');
    expect(nav.router.push).not.toHaveBeenCalled();
  });
  it('empty or malformed fields: field messages, nothing sent', async () => {
    render(<SignInScreen />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    await userEvent.type(email(), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(nav.router.push).not.toHaveBeenCalled();
  });
  it('network failure: a banner, not the credentials message', async () => {
    window.history.replaceState(null, '', '/?sample=error');
    render(<SignInScreen />);
    await userEvent.type(email(), 'aria@example.test');
    await userEvent.type(password(), SAMPLE_PASSWORD);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByText("Couldn't sign in. Check your connection and try again."),
    ).toBeInTheDocument();
    expect(screen.queryByText('Incorrect email or password')).toBeNull();
  });
  it('"Forgot password?" goes to the reset page; the password can be shown', async () => {
    render(<SignInScreen />);
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/reset-password',
    );
    await userEvent.type(password(), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password()).toHaveAttribute('type', 'text');
  });
});

describe('Reset password and link sent (FR_DAU_04)', () => {
  it('sends the link and confirms with the address typed; Back to sign in; Resend', async () => {
    render(<ResetPasswordScreen />);
    expect(screen.getByRole('heading', { name: 'Reset password' })).toBeInTheDocument();
    await userEvent.type(email(), 'someone@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Send link' }));
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText('someone@example.test')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Resend link' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Link sent again.');
  });
  it('the same confirmation for any address (no account lookup shown)', async () => {
    render(<ResetPasswordScreen />);
    await userEvent.type(email(), 'nobody@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Send link' }));
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
  });
  it('invalid email: field message; network failure: banner', async () => {
    render(<ResetPasswordScreen />);
    await userEvent.type(email(), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Send link' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    window.history.replaceState(null, '', '/?sample=error');
    await userEvent.clear(email());
    await userEvent.type(email(), 'a@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Send link' }));
    expect(
      await screen.findByText("Couldn't send the link. Check your connection and try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    );
  });
});
