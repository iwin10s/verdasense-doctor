import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { StateView } from '@/components/ui/StateView';

describe('StateView', () => {
  it('loading is a busy status', () => {
    render(<StateView kind="loading" title="Loading patients" />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });
  it('empty shows title and message', () => {
    render(
      <StateView
        kind="empty"
        title="No patients yet"
        message="Patients appear here once they register."
      />,
    );
    expect(screen.getByRole('heading', { name: 'No patients yet' })).toBeInTheDocument();
    expect(screen.getByText('Patients appear here once they register.')).toBeInTheDocument();
  });
  it('error is an alert with a Retry action', async () => {
    const onClick = vi.fn();
    render(
      <StateView
        kind="error"
        title="Couldn't load patients"
        message="Check your connection and try again."
        action={{ label: 'Retry', onClick }}
      />,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('success and page layout render', () => {
    render(<StateView kind="success" layout="page" title="Check your email" />);
    expect(screen.getByRole('status')).toHaveClass('min-h-panel');
  });
  it('action can be a quiet text button', async () => {
    const onClick = vi.fn();
    render(
      <StateView
        kind="empty"
        title="No matches"
        action={{ label: 'Clear search', variant: 'text', onClick }}
      />,
    );
    const btn = screen.getByRole('button', { name: 'Clear search' });
    expect(btn).toHaveClass('text-primary');
    expect(btn).not.toHaveClass('bg-primary');
    btn.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('lg size: bigger icon circle and more space', () => {
    const { container } = render(<StateView kind="empty" size="lg" title="No patients yet" />);
    expect(container.firstElementChild).toHaveClass('py-3xl');
    expect(container.querySelector('.size-thumb-md')).not.toBeNull();
    expect(container.querySelector('svg')).toHaveClass('size-icon-lg');
  });
});
