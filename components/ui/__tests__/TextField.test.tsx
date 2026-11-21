import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Mail } from 'lucide-react';

import { TextField } from '@/components/ui/TextField';

describe('TextField', () => {
  it('labels the input (label above)', () => {
    render(
      <TextField
        label="Email address"
        kind="email"
        icon={Mail}
        placeholder="Enter your clinic email"
      />,
    );
    const input = screen.getByLabelText('Email address');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('placeholder', 'Enter your clinic email');
  });
  it('shows a hint linked by aria-describedby', () => {
    render(<TextField label="Email address" hint="Use the email your clinic gave you." />);
    const input = screen.getByLabelText('Email address');
    expect(input).toHaveAccessibleDescription('Use the email your clinic gave you.');
  });
  it('error: invalid, message with icon replaces the hint', () => {
    render(
      <TextField
        label="Password"
        kind="password"
        hint="hint"
        error="Incorrect email or password"
      />,
    );
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Incorrect email or password');
    expect(screen.queryByText('hint')).toBeNull();
  });
  it('password: show/hide toggle changes the input type', async () => {
    render(<TextField label="Password" kind="password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it('multiline: textarea with a counter', () => {
    render(
      <TextField
        label="Clinical note"
        kind="multiline"
        maxLength={2000}
        value="Keep dry"
        onChange={() => {}}
      />,
    );
    expect(screen.getByLabelText('Clinical note').tagName).toBe('TEXTAREA');
    expect(screen.getByText('8 / 2000')).toBeInTheDocument();
  });
  it('typing calls onChange (value stays the caller’s)', async () => {
    const onChange = vi.fn();
    render(<TextField label="Name" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('Name'), 'ab');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
  it("a caller's id or aria-describedby can't break the label and error links", () => {
    render(
      <TextField label="Email" id="caller-id" aria-describedby="extra" error="Enter your email" />,
    );
    const input = screen.getByLabelText('Email');
    expect(input.id).not.toBe('caller-id');
    expect(input.getAttribute('aria-describedby')).toMatch(/^extra .+-error$/);
  });
  it('disabled', () => {
    render(<TextField label="Name" disabled />);
    expect(screen.getByLabelText('Name')).toBeDisabled();
  });
});
