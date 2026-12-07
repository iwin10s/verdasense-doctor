import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ToastProvider } from '@/components';
import {
  createSampleStore,
  fireSampleAppointment,
  sampleRepositories,
} from '@/data/sample/repositories';
import { AppointmentsScreen } from '@/features/appointments/components/AppointmentsScreen';
import { NOW } from '@/tests/fixtures/scenarios';

const nav = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const state = { search: '' };
  const router = {
    push: vi.fn(),
    replace: vi.fn((url: string) => {
      state.search = url.includes('?') ? url.slice(url.indexOf('?') + 1) : '';
      listeners.forEach((l) => l());
    }),
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  return { router, state, subscribe };
});
vi.mock('next/navigation', async () => {
  const { useMemo, useSyncExternalStore } = await import('react');
  return {
    useRouter: () => nav.router,
    usePathname: () => '/appointments',
    useSearchParams: () => {
      const search = useSyncExternalStore(nav.subscribe, () => nav.state.search);
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});
const store = vi.hoisted(() => ({ current: null as ReturnType<typeof createSampleStore> | null }));
vi.mock('@/data/source', () => ({ repositories: async () => sampleRepositories(store.current!) }));

function renderScreen({ search = '', scenario = 'normal' } = {}) {
  nav.state.search = search;
  window.history.replaceState(null, '', scenario === 'normal' ? '/' : `/?sample=${scenario}`);
  store.current = createSampleStore(NOW, { latencyMs: 0 });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AppointmentsScreen />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { ...view, client };
}
const table = () => screen.getByRole('table', { name: 'Appointments' });
const textOf = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ');
const row = (name: string) =>
  within(table()).getByRole('row', { name: `Open appointment details for ${name}` });

afterEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('Appointments (FR_DAP_01–05)', () => {
  it('Upcoming: grouped by day; name, date, time, type, status on every row; never Booked/Completed', async () => {
    renderScreen();
    await screen.findByText('Showing 6 upcoming appointments');
    await screen.findByText('Not found in Google Calendar'); // calendar merged
    const text = textOf(table());
    expect(text).toMatch(/Today, 20 Nov.*Tomorrow, 21 Nov.*Mon, 23 Nov/);
    expect(textOf(row('Daniel Tan'))).toMatch(/20 Nov 2026.*3:00 PM.*Video call.*Confirmed/);
    expect(textOf(row('Department clinical review'))).toMatch(
      /9:00 AM.*Calendar event.*Added in Google Calendar/,
    );
    expect(textOf(row('Kumar Selvam'))).toContain('Not found in Google Calendar');
    expect(screen.getByText('Showing 6 upcoming appointments')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(
      /Booked|Completed|Synced|Search appointments|Filter|New Appointment|Reschedule/,
    );
  });
  it('Past: latest first, Confirmed and Cancelled (A3); the view is in the URL', async () => {
    renderScreen();
    await screen.findByText('Showing 6 upcoming appointments');
    await userEvent.click(screen.getByRole('tab', { name: 'Past' }));
    expect(nav.router.replace).toHaveBeenLastCalledWith('/appointments?view=past', {
      scroll: false,
    });
    expect(await screen.findByText('Showing 4 past appointments')).toBeInTheDocument();
    expect(textOf(row('Nadia Ismail'))).toContain('Cancelled');
    expect(textOf(row('Lim Mei Ying'))).toContain('Confirmed');
    expect(textOf(row('Daniel Tan'))).toContain('Status unknown');
    expect(textOf(row('Daniel Tan'))).not.toMatch(/Confirmed|Cancelled/);
    expect(textOf(table())).toMatch(/Wed, 18 Nov.*Sun, 15 Nov.*Wed, 11 Nov/);
  });
  it('detail panel: schedule, type, status, Meet link (A2) with Join and Copy; Profile link; no clinical notes', async () => {
    renderScreen();
    await userEvent.click(
      await screen.findByRole('row', { name: 'Open appointment details for Daniel Tan' }),
    );
    const panel = await screen.findByRole('dialog', { name: 'Appointment details' });
    expect(textOf(panel)).toMatch(/Fri, 20 Nov 2026 · 3:00 PM \(1h\)/);
    expect(textOf(panel)).toMatch(/Video call.*Confirmed/);
    expect(within(panel).getByRole('link', { name: 'Join video call' })).toHaveAttribute(
      'href',
      'https://meet.google.com/demo-a-2',
    );
    expect(within(panel).getByRole('link', { name: /Profile/ })).toHaveAttribute(
      'href',
      '/patients/p-daniel',
    );
    expect(textOf(panel)).not.toMatch(/Clinical Context|Reason for visit|Synced/);
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    await userEvent.click(within(panel).getByRole('button', { name: 'Copy link' }));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://meet.google.com/demo-a-2');
    expect(await screen.findByText('Link copied.')).toBeInTheDocument();
  });
  it('A5: the missing-event row says so in the panel; A4: calendar-only entry has no profile link', async () => {
    renderScreen({ search: 'appointment=a-5' });
    const panel = await screen.findByRole('dialog', { name: 'Appointment details' });
    await waitFor(() =>
      expect(textOf(panel)).toContain(
        "This appointment's Google Calendar event is missing or cancelled.",
      ),
    );
    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    await userEvent.click(
      screen.getByRole('row', { name: 'Open appointment details for Department clinical review' }),
    );
    const cal = await screen.findByRole('dialog', { name: 'Appointment details' });
    expect(within(cal).queryByRole('link', { name: /Profile/ })).toBeNull();
    expect(textOf(cal)).toContain('Added in Google Calendar');
  });
  it('A6 calendar fails: the table still shows, a sync error with Retry, no calendar-only rows or flags', async () => {
    renderScreen({ scenario: 'calendar-error' });
    expect(await screen.findByText('Google Calendar sync error')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(await screen.findByText('Showing 5 upcoming appointments')).toBeInTheDocument();
    expect(screen.queryByText('Department clinical review')).toBeNull();
    expect(screen.queryByText('Not found in Google Calendar')).toBeNull();
  });
  it('empty and error states', async () => {
    const { unmount, client } = renderScreen({ scenario: 'empty' });
    expect(await screen.findByText('No upcoming appointments')).toBeInTheDocument();
    // The calendar part has answered too: no query is still fetching.
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(screen.getByText('No upcoming appointments')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    unmount();
    renderScreen({ scenario: 'error' });
    expect(await screen.findByText("Couldn't load appointments")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
  it('live change (FR_DAP_04): the new row appears in place with a Toast; the open panel stays open; View opens it', async () => {
    renderScreen({ search: 'appointment=a-1' });
    await screen.findByRole('dialog', { name: 'Appointment details' });
    act(() => fireSampleAppointment(store.current!));
    expect(
      await screen.findByText(
        /New appointment: Grace Wong · Sun,\s22\sNov\s2026 · 9:00\sAM \(1h\)/,
      ),
    ).toBeInTheDocument();
    expect(textOf(table())).toContain('Grace Wong');
    expect(screen.getByRole('dialog', { name: 'Appointment details' })).toBeInTheDocument();
    expect(textOf(screen.getByRole('dialog', { name: 'Appointment details' }))).toContain(
      'Aisyah Rahman',
    );
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(nav.router.replace).toHaveBeenLastCalledWith('/appointments?appointment=a-live-1', {
      scroll: false,
    });
  });
  it('live cancel: the Toast; the row leaves Upcoming (decision 41); an open panel stays open', async () => {
    renderScreen({ search: 'appointment=a-3' });
    await screen.findByText('Showing 6 upcoming appointments');
    const panel = screen.getByRole('dialog', { name: 'Appointment details' });
    expect(textOf(panel)).toContain('Priya Nair');
    act(() => fireSampleAppointment(store.current!, 'cancel'));
    expect(
      await screen.findByText(
        /Appointment cancelled: Priya Nair · Sat,\s21\sNov\s2026 · 11:00\sAM/,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText('Showing 5 upcoming appointments')).toBeInTheDocument();
    expect(
      screen.queryByRole('row', { name: 'Open appointment details for Priya Nair' }),
    ).toBeNull();
    // The doctor's context stays: the panel is still open, now "Cancelled".
    expect(textOf(screen.getByRole('dialog', { name: 'Appointment details' }))).toContain(
      'Cancelled',
    );
  });
  it.each([
    [
      'update',
      'Aisyah Rahman',
      /Appointment updated: Aisyah Rahman · Fri,\s20\sNov\s2026 · 11:00\sAM/,
      '11:00 AM',
    ],
  ] as const)(
    'live %s: the matching Toast and the row changes in place',
    async (kind, name, toast, cell) => {
      renderScreen();
      await screen.findByText('Showing 6 upcoming appointments');
      act(() => fireSampleAppointment(store.current!, kind));
      expect(await screen.findByText(toast)).toBeInTheDocument();
      await waitFor(() => expect(textOf(row(name))).toContain(cell));
    },
  );
});
