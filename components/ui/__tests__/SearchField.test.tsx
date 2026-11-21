import { act, fireEvent, render, screen } from '@testing-library/react';

import { SearchField } from '@/components/ui/SearchField';

describe('SearchField', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('debounces typing and trims the value', () => {
    const onSearch = vi.fn();
    render(<SearchField label="Search patients" onSearch={onSearch} />);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search patients' }), {
      target: { value: ' Ais ' },
    });
    expect(onSearch).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('Ais');
  });
  it('does not fire on mount', () => {
    const onSearch = vi.fn();
    render(<SearchField label="Search" defaultValue="Dan" onSearch={onSearch} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(onSearch).not.toHaveBeenCalled();
  });
  it('clear empties the field and searches at once', () => {
    const onSearch = vi.fn();
    render(<SearchField label="Search" defaultValue="Dan" onSearch={onSearch} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('');
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
  it("clear keeps focus in the field and doesn't repeat an empty search", () => {
    const onSearch = vi.fn();
    render(<SearchField label="Search" onSearch={onSearch} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('searchbox')).toHaveFocus();
    expect(onSearch).not.toHaveBeenCalled(); // 'x' was never sent; '' was already the last value
  });
});
