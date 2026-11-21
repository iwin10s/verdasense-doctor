import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/Button';

describe('Button', () => {
  it('renders its label and calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save note</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });
  it.each(['primary', 'secondary', 'tonal', 'text', 'destructive'] as const)(
    'variant %s renders',
    (variant) => {
      render(<Button variant={variant}>{variant}</Button>);
      expect(screen.getByRole('button', { name: variant })).toBeInTheDocument();
    },
  );
  it('loading: busy, disabled, and blocks clicks', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Sign in
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Sign in' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
  it('shows a leading icon, hidden from screen readers', () => {
    const { container } = render(<Button icon={Plus}>Add</Button>);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden');
  });
});
