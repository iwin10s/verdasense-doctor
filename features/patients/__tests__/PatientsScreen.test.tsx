import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ToastProvider } from '@/components';
import { createSampleStore, fireSampleCheck, sampleRepositories } from '@/data/sample/repositories';
import { PatientsScreen } from '@/features/patients/components/PatientsScreen';
import { NOW } from '@/tests/fixtures/scenarios';

const nav = vi.hoisted(() => {
  const router = { push: vi.fn(), replace: vi.fn() };
  return { router, push: router.push, replace: router.replace, search: '' };
});
vi.mock('next/navigation', () => ({
  // Stable like Next's router, so effects don't resubscribe every render.
  useRouter: () => nav.router,
  usePathname: () => '/patients',
  useSearchParams: () => new URLSearchParams(nav.search),
}));

const store = vi.hoisted(() => ({ current: null as ReturnType<typeof createSampleStore> | null }));
vi.mock('@/data/source', () => ({
  repositories: async () => sampleRepositories(store.current!),
}));

function renderScreen({ search = '', scenario = 'normal' } = {}) {
  nav.search = search;
  window.history.replaceState(
    null,
    '',
    scenario === 'normal' ? '/patients' : `/patients?sample=${scenario}`,
  );
  store.current = createSampleStore(NOW, { latencyMs: 0 });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <PatientsScreen />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('Patients screen', () => {
  it('list: count, first page of 8, pagination, the §11 column title', async () => {
    renderScreen();
    expect(await screen.findByText('9 patients')).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Patients' });
    expect(within(table).getAllByRole('row')).toHaveLength(1 + 8);
    expect(
      within(table).getByRole('columnheader', { name: 'Wound size trend' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Showing 1–8 of 9 patients')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Healing trend|MRN|Default Wound|Filter/);
  });
  it('row opens the patient', async () => {
    renderScreen();
    await userEvent.click(await screen.findByRole('row', { name: 'Open Daniel Tan' }));
    expect(nav.push).toHaveBeenCalledWith('/patients/p-daniel');
  });
  it('search comes from the URL (q) and typing updates it', async () => {
    renderScreen({ search: 'q=tan' });
    expect(await screen.findByText('1 patient')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'Open Daniel Tan' })).toBeInTheDocument();
    const box = screen.getByRole('searchbox', { name: 'Search patients by name' });
    expect(box).toHaveValue('tan');
    await userEvent.clear(box);
    await userEvent.type(box, 'priya');
    await waitFor(() =>
      expect(nav.replace).toHaveBeenLastCalledWith('/patients?q=priya', { scroll: false }),
    );
  });
  it('no matches: names the query, no MRN, Clear search resets q', async () => {
    renderScreen({ search: 'q=zzz' });
    expect(
      await screen.findByRole('heading', { name: "No patients match 'zzz'" }),
    ).toBeInTheDocument();
    expect(screen.getByText('0 patients')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('MRN');
    // The search field's ✕ is also "Clear search" (as in Stitch); use the message's link.
    const message = screen
      .getByRole('heading', { name: "No patients match 'zzz'" })
      .closest('[role="status"]') as HTMLElement;
    await userEvent.click(within(message).getByRole('button', { name: 'Clear search' }));
    expect(nav.replace).toHaveBeenCalledWith('/patients', { scroll: false });
    // The mocked router doesn't update `?q=` (like Next, where replace lands
    // later): the box must still be empty, not refilled with the old query.
    expect(screen.getByRole('searchbox', { name: 'Search patients by name' })).toHaveValue('');
  });
  it('Back/Forward to a searched roster: the box shows ?q= and the list is filtered', async () => {
    // Search and paging use router.replace (no history entries), so Back or
    // Forward reaches the roster by mounting it again with the URL's query.
    renderScreen({ search: 'q=priya' });
    expect(await screen.findByText('1 patient')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search patients by name' })).toHaveValue('priya');
    const table = screen.getByRole('table', { name: 'Patients' });
    expect(within(table).getAllByRole('row')).toHaveLength(1 + 1);
    expect(table.textContent).toContain('Priya Nair');
  });
  it('FR_PAT_04 empty clinic', async () => {
    renderScreen({ scenario: 'empty' });
    expect(await screen.findByRole('heading', { name: 'No patients yet' })).toBeInTheDocument();
    expect(
      screen.getByText('Patients appear here once they register with your clinic.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
  });
  it('error: readable message and Retry, no raw error text', async () => {
    renderScreen({ scenario: 'error' });
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load patient data");
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Network|DataError/);
  });
  it('loading: busy table with skeletons', () => {
    renderScreen({ scenario: 'loading' });
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(6);
  });
  it('live update: Toast with View, roster refreshes in place, search kept', async () => {
    renderScreen({ search: 'q=lim' });
    expect(await screen.findByText('1 patient')).toBeInTheDocument();
    // A live check is newer than the sample data (an hour after NOW).
    act(() => fireSampleCheck(store.current!, new Date(NOW.getTime() + 60 * 60 * 1000)));
    const toasts = screen.getByRole('region', { name: 'Notifications' });
    await waitFor(() => expect(toasts).toHaveTextContent('New check from Lim Mei Ying · Head'));
    await userEvent.click(within(toasts).getByRole('button', { name: 'View' }));
    expect(nav.push).toHaveBeenCalledWith('/patients/p-lim');
    expect(screen.getByRole('searchbox')).toHaveValue('lim');
    await waitFor(() =>
      expect(screen.getByRole('row', { name: 'Open Lim Mei Ying' })).toHaveTextContent('4.0 cm²'),
    );
  });
});
