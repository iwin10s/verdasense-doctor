import { render, screen } from '@testing-library/react';

import { AuthLayout } from '@/components/layout/AuthLayout';

describe('AuthLayout', () => {
  it('shows the product name, portal subtitle and the children', () => {
    render(
      <AuthLayout>
        <form aria-label="Sign in" />
      </AuthLayout>,
    );
    expect(screen.getByText('VerdaSense Clinic')).toBeInTheDocument();
    expect(screen.getByText('Clinician portal')).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Sign in' })).toBeInTheDocument();
  });
  it('optional title and description', () => {
    render(
      <AuthLayout title="Reset password" description="We'll email you a reset link.">
        <p>form</p>
      </AuthLayout>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Reset password' })).toBeInTheDocument();
    expect(screen.getByText("We'll email you a reset link.")).toBeInTheDocument();
  });
  it('shows the WebP illustration as decoration from lg (1024px) up only', () => {
    const { container } = render(
      <AuthLayout>
        <p>x</p>
      </AuthLayout>,
    );
    const art = screen.getByTestId('auth-illustration');
    expect(art).toHaveAttribute('aria-hidden');
    expect(art).toHaveClass('hidden', 'lg:block');
    const img = art.querySelector('img');
    expect(img).toHaveAttribute('alt', '');
    expect(img?.getAttribute('src')).toMatch(/auth-illustration\.webp/);
    expect(img).toHaveClass('object-cover', 'object-left');
    // Below lg: a narrow one-column card; full 896px two-column card from lg.
    const card = container.firstElementChild!;
    expect(card).toHaveClass('max-w-dialog', 'lg:max-w-auth-card', 'lg:grid-cols-2');
  });
  it('never says HealingVision', () => {
    const { container } = render(
      <AuthLayout>
        <p>x</p>
      </AuthLayout>,
    );
    expect(container.textContent).not.toMatch(/HealingVision/i);
  });
});
