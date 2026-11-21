import { guardedLeave, setLeaveGuard } from '@/lib/leaveGuard';

describe('leaveGuard', () => {
  afterEach(() => setLeaveGuard(null));
  it('without a guard, leaving proceeds at once', () => {
    const proceed = vi.fn();
    guardedLeave(proceed);
    expect(proceed).toHaveBeenCalledTimes(1);
  });
  it('a registered guard decides', () => {
    const asked: Array<() => void> = [];
    setLeaveGuard((p) => asked.push(p));
    const proceed = vi.fn();
    guardedLeave(proceed);
    expect(proceed).not.toHaveBeenCalled();
    asked[0]!();
    expect(proceed).toHaveBeenCalledTimes(1);
  });
});
