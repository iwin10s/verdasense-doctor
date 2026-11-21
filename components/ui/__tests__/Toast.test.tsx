import { act, fireEvent, render, screen } from '@testing-library/react';

import { ToastProvider, useToast } from '@/components/ui/Toast';

let n = 0;
function Trigger({
  withAction = false,
  onView = () => {},
}: {
  withAction?: boolean;
  onView?: () => void;
}) {
  const show = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        n += 1;
        show({
          message: `New check ${n}`,
          tone: 'info',
          action: withAction ? { label: 'View', onClick: onView } : undefined,
        });
      }}
    >
      fire
    </button>
  );
}

const toasts = () => screen.queryAllByTestId('toast');

describe('Toast', () => {
  beforeEach(() => {
    n = 0;
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('announces through one polite live region and closes itself after 6 s', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('fire'));
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveTextContent('New check 1');
    expect(screen.queryByRole('status')).toBeNull(); // no nested live regions
    act(() => vi.advanceTimersByTime(6000));
    expect(toasts()).toHaveLength(0);
  });
  it("a second toast doesn't restart the first one's timer", () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('fire'));
    act(() => vi.advanceTimersByTime(5000));
    fireEvent.click(screen.getByText('fire'));
    act(() => vi.advanceTimersByTime(1000));
    expect(toasts()).toHaveLength(1);
    expect(screen.getByRole('region')).not.toHaveTextContent('New check 1');
    act(() => vi.advanceTimersByTime(5000));
    expect(toasts()).toHaveLength(0);
  });
  it('pauses while hovered or focused, then resumes with the time left', () => {
    render(
      <ToastProvider>
        <Trigger withAction />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('fire'));
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.mouseEnter(toasts()[0]!);
    act(() => vi.advanceTimersByTime(10000));
    expect(toasts()).toHaveLength(1);
    fireEvent.mouseLeave(toasts()[0]!);
    act(() => vi.advanceTimersByTime(1900));
    expect(toasts()).toHaveLength(1);
    act(() => vi.advanceTimersByTime(200));
    expect(toasts()).toHaveLength(0);
    fireEvent.click(screen.getByText('fire'));
    fireEvent.focus(screen.getByRole('button', { name: 'View' }));
    act(() => vi.advanceTimersByTime(10000));
    expect(toasts()).toHaveLength(1);
  });
  it('View action calls back and dismisses', () => {
    const onView = vi.fn();
    render(
      <ToastProvider>
        <Trigger withAction onView={onView} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('fire'));
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(onView).toHaveBeenCalledOnce();
    expect(toasts()).toHaveLength(0);
  });
  it('dismiss button', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('fire'));
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(toasts()).toHaveLength(0);
  });
  it('floats over the page (fixed), so content never reflows', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    expect(screen.getByRole('region', { name: 'Notifications' })).toHaveClass('fixed');
  });
  it('useToast outside the provider fails loudly', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});
