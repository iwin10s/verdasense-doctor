import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Pagination } from '@/components/ui/Pagination';

describe('Pagination', () => {
  it('summary, current page and navigation', async () => {
    const onChange = vi.fn();
    render(
      <Pagination page={1} pageSize={8} total={24} itemLabel="patients" onChange={onChange} />,
    );
    expect(screen.getByText('Showing 1–8 of 24 patients')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: /Previous/ })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(onChange.mock.calls).toEqual([[2], [3]]);
  });
  it('last page and empty list', () => {
    const { rerender } = render(
      <Pagination page={3} pageSize={8} total={20} itemLabel="patients" onChange={() => {}} />,
    );
    expect(screen.getByText('Showing 17–20 of 20 patients')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next/ })).toBeDisabled();
    rerender(
      <Pagination page={1} pageSize={8} total={0} itemLabel="patients" onChange={() => {}} />,
    );
    expect(screen.getByText('Showing 0–0 of 0 patients')).toBeInTheDocument();
  });
});
