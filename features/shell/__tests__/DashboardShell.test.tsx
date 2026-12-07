import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createSampleStore, sampleRepositories } from '@/data/sample/repositories';
import { DashboardShell } from '@/features/shell/DashboardShell';
import { setLeaveGuard } from '@/lib/leaveGuard';
import { readDraft, writeDraft } from '@/lib/noteDrafts';
import { NOW } from '@/tests/fixtures/scenarios';

const nav = vi.hoisted(() => ({ router: { push: vi.fn(), replace: vi.fn() } }));
vi.mock('next/navigation', () => ({
  useRouter: () => nav.router,
  usePathname: () => '/patients',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/data/source', () => ({
  repositories: async () => sampleRepositories(createSampleStore(NOW, { latencyMs: 0 })),
}));

afterEach(() => {
  setLeaveGuard(null);
  window.sessionStorage.clear();
  vi.clearAllMocks();
});

describe('DashboardShell · Sign out', () => {
  it('clears every note draft, then signs out (plan §3 decision 37)', async () => {
    writeDraft('S1-4', 'draft one');
    writeDraft('S2-3', 'draft two');
    window.sessionStorage.setItem('unrelated', 'kept');
    render(<DashboardShell>content</DashboardShell>);
    await userEvent.click(screen.getByRole('button', { name: /Sign out/ }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/sign-in'));
    expect(readDraft('S1-4')).toBeNull();
    expect(readDraft('S2-3')).toBeNull();
    expect(window.sessionStorage.getItem('unrelated')).toBe('kept');
  });
  it('asks the registered guard first (unsaved note) and does nothing until it proceeds', async () => {
    const asked: Array<() => void> = [];
    setLeaveGuard((proceed) => asked.push(proceed));
    writeDraft('S1-4', 'draft');
    render(<DashboardShell>content</DashboardShell>);
    await userEvent.click(screen.getByRole('button', { name: /Sign out/ }));
    expect(asked).toHaveLength(1);
    expect(readDraft('S1-4')).toBe('draft');
    expect(nav.router.push).not.toHaveBeenCalled();
    asked[0]!();
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/sign-in'));
    expect(readDraft('S1-4')).toBeNull();
  });
});
