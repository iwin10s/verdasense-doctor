import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ToastProvider } from '@/components';
import { emitLiveEvent } from '@/data/sample/controller';
import { createSampleStore, fireSampleCheck, sampleRepositories } from '@/data/sample/repositories';
import { PatientDetailScreen } from '@/features/patient-detail/components/PatientDetailScreen';
import { guardedLeave } from '@/lib/leaveGuard';
import { readDraft } from '@/lib/noteDrafts';
import { NOW } from '@/tests/fixtures/scenarios';

// The URL is the state: replace() writes it and re-renders readers, like Next.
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
    usePathname: () => '/patients/p',
    useSearchParams: () => {
      const search = useSyncExternalStore(nav.subscribe, () => nav.state.search);
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});

const store = vi.hoisted(() => ({
  current: null as ReturnType<typeof createSampleStore> | null,
  /** While set, image URLs wait for it (a slow storage). */
  imageGate: null as Promise<void> | null,
}));
vi.mock('@/data/source', () => ({
  repositories: async () => {
    const repos = sampleRepositories(store.current!);
    const imagesFor = repos.storage.imagesFor;
    return {
      ...repos,
      storage: {
        imagesFor: async (check: Parameters<typeof imagesFor>[0]) => {
          await store.imageGate;
          return imagesFor(check);
        },
      },
    };
  },
}));

function renderScreen(patientId: string, { search = '', scenario = 'normal' } = {}) {
  nav.state.search = search;
  window.history.replaceState(null, '', scenario === 'normal' ? '/' : `/?sample=${scenario}`);
  store.current = createSampleStore(NOW, { latencyMs: 0 });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <PatientDetailScreen patientId={patientId} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}
/** Text with every run of whitespace (U+00A0 included) as one space. */
const textOf = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ');
const checksList = () => screen.getByRole('region', { name: 'Checks' });
const rows = () => within(checksList()).getAllByRole('button');
const selectedRow = () => within(checksList()).getByRole('button', { current: true });

// Drafts (sessionStorage) are written when a composer unmounts, i.e. during
// RTL's cleanup after each test, so start every test with a clean store.
beforeEach(() => window.sessionStorage.clear());

afterEach(() => {
  store.imageGate = null;
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('Patient detail · Checks tab', () => {
  it('header, site chips, tabs (§11 "Checks"), checks newest first with the newest selected', async () => {
    renderScreen('p-aisyah');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aisyah Rahman' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /breadcrumb/i })).toHaveTextContent(
      'PatientsAisyah Rahman',
    );
    expect(screen.getByRole('radio', { name: 'Left leg (6 checks)' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Unnamed wound (2 checks)' })).not.toBeChecked();
    expect(screen.getByRole('tab', { name: 'Checks' })).toHaveAttribute('aria-selected', 'true');
    expect(rows()).toHaveLength(6);
    expect(textOf(selectedRow())).toContain('16.8 cm²');
    expect(textOf(selectedRow())).toContain('Note added · Dr. Aria');
    expect(document.body.textContent).not.toMatch(
      /Records|Default Wound|MRN|Patient ID|HealingVision/,
    );
  });
  it('selected check: area, delta since the previous check, tissue with labels and the AI tag', async () => {
    renderScreen('p-aisyah');
    await screen.findByRole('heading', { level: 1 });
    expect(textOf(screen.getByText('Wound area').parentElement)).toContain('16.8 cm²');
    expect(screen.getByText(/since 12\sNov/)).toBeInTheDocument();
    expect(screen.getByText('AI-generated')).toBeInTheDocument();
    for (const t of ['Granulation', 'Slough', 'Necrotic'])
      expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    expect(await screen.findByRole('radio', { name: 'Outline' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('radio', { name: 'Tissue map' })).toBeEnabled();
  });
  it('selecting a check writes it to the URL; the oldest has no delta', async () => {
    renderScreen('p-aisyah');
    await screen.findByRole('heading', { level: 1 });
    await userEvent.click(rows()[5]!);
    expect(nav.router.replace).toHaveBeenLastCalledWith('/patients/p?site=Left+leg&check=S1-0', {
      scroll: false,
    });
    expect(textOf(selectedRow())).toContain('25.2 cm²');
    expect(screen.queryByText(/since/)).toBeNull();
  });
  it('switching site clears the check and shows that site', async () => {
    renderScreen('p-aisyah', { search: 'check=S1-2' });
    await screen.findByRole('heading', { level: 1 });
    await userEvent.click(screen.getByRole('radio', { name: 'Unnamed wound (2 checks)' }));
    expect(nav.router.replace).toHaveBeenLastCalledWith('/patients/p?site=Default+Wound', {
      scroll: false,
    });
    expect(rows()).toHaveLength(2);
  });
  it('switching site: frame and thumbnails show loading (never "Photo unavailable") until the images arrive', async () => {
    renderScreen('p-aisyah');
    await screen.findByRole('radio', { name: 'Outline' }); // first site's images loaded
    let open!: () => void;
    store.imageGate = new Promise<void>((resolve) => (open = resolve));
    await userEvent.click(screen.getByRole('radio', { name: 'Unnamed wound (2 checks)' }));
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(screen.queryByText('Photo unavailable')).toBeNull();
    expect(screen.getByTestId('frame-loading')).toBeInTheDocument();
    expect(within(checksList()).getAllByTestId('thumb-loading')).toHaveLength(2);
    act(() => open());
    expect(await screen.findByRole('radio', { name: 'Outline' })).toBeInTheDocument();
    expect(within(checksList()).queryAllByTestId('thumb-loading')).toHaveLength(0);
    expect(screen.queryByText('Photo unavailable')).toBeNull();
  });
  it('S8 box-only check: approx. area, "Tissue unavailable", Outline and Tissue map disabled, message, no delta', async () => {
    renderScreen('p-nadia');
    await screen.findByRole('heading', { level: 1 });
    expect(textOf(selectedRow())).toContain('approx. 13.0 cm²');
    expect(textOf(selectedRow())).toContain('Tissue unavailable');
    expect(await screen.findByRole('radio', { name: 'Photo' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('radio', { name: 'Outline' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Tissue map' })).toBeDisabled();
    expect(screen.getByText('Tissue breakdown unavailable for this check.')).toBeInTheDocument();
    expect(screen.queryByText('AI-generated')).toBeNull();
    expect(screen.queryByText(/since/)).toBeNull();
  });
  it('S7 no scale: px² area', async () => {
    renderScreen('p-kumar');
    await screen.findByRole('heading', { level: 1 });
    expect(textOf(selectedRow())).toContain('approx. 11,440 px²');
  });
  it('patient profile panel: rows from data, missing ones hidden, neutral clinic', async () => {
    renderScreen('p-aisyah');
    await userEvent.click(await screen.findByRole('button', { name: 'Patient profile' }));
    const panel = await screen.findByRole('dialog', { name: 'Patient profile' });
    expect(textOf(panel)).toContain('Demo Clinic');
    expect(textOf(panel)).toContain('2 (Left leg, Unnamed wound)');
    expect(textOf(panel)).toContain('1 Sep 2026');
    expect(panel.textContent).not.toMatch(/UMMC|Universiti/);
  });
  it('no checks: header and empty message, no tabs', async () => {
    renderScreen('p-ben');
    expect(await screen.findByText('No checks yet')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Ben Carter' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();
  });
  it('unknown patient: "Patient not found" with a way back', async () => {
    renderScreen('p-nobody');
    expect(await screen.findByText('Patient not found')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to patients' }));
    expect(nav.router.push).toHaveBeenCalledWith('/patients');
  });
  it('error: message and Retry', async () => {
    renderScreen('p-aisyah', { scenario: 'error' });
    expect(await screen.findByText("Couldn't load this patient")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
  it('loading: busy skeleton', () => {
    renderScreen('p-aisyah', { scenario: 'loading' });
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  });
  it('live check: appears in place with a Toast; the selection stays; View selects the new check', async () => {
    renderScreen('p-lim');
    await screen.findByRole('heading', { level: 1, name: 'Lim Mei Ying' });
    const before = rows().length;
    const selectedText = selectedRow().textContent;
    act(() => fireSampleCheck(store.current!, new Date(NOW.getTime() + 3600_000)));
    await waitFor(() => expect(rows()).toHaveLength(before + 1));
    expect(selectedRow().textContent).toBe(selectedText);
    // Images stay in place while the new check's URLs load (no loading reset).
    expect(screen.getByRole('img', { name: /\(Outline\)$/ })).toBeInTheDocument();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    expect(screen.getByText('New check from Lim Mei Ying · Head')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(nav.router.replace).toHaveBeenLastCalledWith('/patients/p?site=Head&check=live-1', {
      scroll: false,
    });
    await waitFor(() => expect(textOf(selectedRow())).toContain('4.0 cm²'));
  });
  it('live check on another site: site, selected older check, detail and open profile panel all stay', async () => {
    renderScreen('p-aisyah', { search: 'check=S1-2' });
    await screen.findByRole('heading', { level: 1, name: 'Aisyah Rahman' });
    const selected = textOf(selectedRow());
    expect(selected).toContain('22.1 cm²');
    await screen.findByRole('radio', { name: 'Outline' }); // images loaded
    const detail = textOf(screen.getByText('Wound area').closest('section'));
    await userEvent.click(screen.getByRole('button', { name: 'Patient profile' }));
    expect(await screen.findByRole('dialog', { name: 'Patient profile' })).toBeInTheDocument();
    act(() =>
      fireSampleCheck(store.current!, new Date(NOW.getTime() + 3600_000), {
        patient: 'p-aisyah',
        site: 'Default Wound',
      }),
    );
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: 'Unnamed wound (3 checks)' })).toBeInTheDocument(),
    );
    expect(screen.getByRole('radio', { name: 'Left leg (6 checks)' })).toBeChecked();
    expect(textOf(selectedRow())).toBe(selected);
    expect(textOf(screen.getByText('Wound area').closest('section'))).toBe(detail);
    expect(screen.getByRole('dialog', { name: 'Patient profile' })).toBeInTheDocument();
    expect(screen.getByText('New check from Aisyah Rahman · Unnamed wound')).toBeInTheDocument();
  });
  it('live check for another patient: ignored', async () => {
    renderScreen('p-aisyah');
    await screen.findByRole('heading', { level: 1 });
    act(() => fireSampleCheck(store.current!, new Date(NOW.getTime() + 3600_000)));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByText(/New check from/)).toBeNull();
  });
});

describe('Patient detail · Progress tab', () => {
  const chartRows = () =>
    within(screen.getByRole('table', { name: 'Wound size by check' })).getAllByRole('row').length -
    1;

  it('S1: summary (trend, change since, checks), chart points, tissue history, timeline with legend', async () => {
    renderScreen('p-aisyah', { search: 'tab=progress' });
    const summary = await screen.findByRole('region', { name: 'Progress summary' });
    expect(screen.getByRole('tab', { name: 'Progress' })).toHaveAttribute('aria-selected', 'true');
    expect(textOf(summary)).toContain('Getting smaller');
    expect(textOf(summary)).toContain('25.2 cm² → 16.8 cm²');
    expect(textOf(summary)).toContain('Change since 15 Oct: ↓ 33.3% smaller');
    expect(textOf(summary)).toContain('6 checks');
    expect(screen.getByRole('heading', { name: 'Wound area (cm²)' })).toBeInTheDocument();
    expect(chartRows()).toBe(6);
    const tissue = screen.getByRole('region', { name: 'Tissue composition' });
    expect(textOf(tissue)).toContain('(Latest)');
    expect(textOf(tissue)).toContain('(Baseline)');
    expect(textOf(tissue)).toContain('Granulation +30 pts since 15 Oct');
    const timeline = screen.getByRole('region', { name: 'Tissue map timeline' });
    expect(
      within(timeline)
        .getAllByRole('listitem')
        .filter((li) => li.closest('ol')),
    ).toHaveLength(6);
    expect(textOf(timeline)).toMatch(/Granulation.*Slough.*Necrotic/);
    expect(textOf(timeline)).toContain('6 serial checks');
    expect(document.body.textContent).not.toMatch(
      /Healing trend|Based on the last|Total reduction|overall|Records|Not enough data|% since baseline/,
    );
  });
  it('"Change since" uses the injected clock, not the wall clock (system time in 2027)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-02-01T00:00:00Z'));
    try {
      renderScreen('p-aisyah', { search: 'tab=progress' });
      const summary = await screen.findByRole('region', { name: 'Progress summary' });
      expect(textOf(summary)).toContain('Change since 15 Oct: ↓ 33.3% smaller');
    } finally {
      vi.useRealTimers();
    }
  });
  it('S4 one check: "Not enough checks yet", "—" change, one-check chart note', async () => {
    renderScreen('p-lim', { search: 'tab=progress' });
    const summary = await screen.findByRole('region', { name: 'Progress summary' });
    expect(textOf(summary)).toContain('Not enough checks yet');
    expect(textOf(summary)).toContain('Change since first check: —');
    expect(
      screen.getByText('One check so far. The line appears after the next check.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Tissue change appears after the next check with a tissue result.'),
    ).toBeInTheDocument();
  });
  it('S8: the latest check without tissue is marked in the timeline', async () => {
    renderScreen('p-nadia', { search: 'tab=progress' });
    const timeline = await screen.findByRole('region', { name: 'Tissue map timeline' });
    expect(within(timeline).getByText('Tissue unavailable')).toBeInTheDocument();
  });
  it('S7 no scale: chart title in px²', async () => {
    renderScreen('p-kumar', { search: 'tab=progress' });
    expect(await screen.findByRole('heading', { name: 'Wound area (px²)' })).toBeInTheDocument();
  });
  it('site chips switch the whole tab (FR_HEA_04); "Unnamed wound" for the stored default', async () => {
    renderScreen('p-aisyah', { search: 'tab=progress' });
    await screen.findByRole('region', { name: 'Progress summary' });
    await userEvent.click(screen.getByRole('radio', { name: 'Unnamed wound (2 checks)' }));
    await waitFor(() => expect(chartRows()).toBe(2));
    expect(textOf(screen.getByRole('region', { name: 'Progress summary' }))).toContain('2 checks');
    expect(screen.getByRole('tab', { name: 'Progress' })).toHaveAttribute('aria-selected', 'true');
  });
  it('live check: new chart point and timeline item in place, tab and open panel kept (FR_HEA_05)', async () => {
    renderScreen('p-aisyah', { search: 'tab=progress' });
    await screen.findByRole('region', { name: 'Progress summary' });
    await userEvent.click(screen.getByRole('button', { name: 'Patient profile' }));
    await screen.findByRole('dialog', { name: 'Patient profile' });
    act(() =>
      fireSampleCheck(store.current!, new Date(NOW.getTime() + 3600_000), {
        patient: 'p-aisyah',
        site: 'Left leg',
        maskCm2: 15.9,
      }),
    );
    await waitFor(() => expect(chartRows()).toBe(7));
    const timeline = screen.getByRole('region', { name: 'Tissue map timeline' });
    expect(
      within(timeline)
        .getAllByRole('listitem')
        .filter((li) => li.closest('ol')),
    ).toHaveLength(7);
    expect(screen.getByRole('tab', { name: 'Progress' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('dialog', { name: 'Patient profile' })).toBeInTheDocument();
    expect(screen.getByText('New check from Aisyah Rahman · Left leg')).toBeInTheDocument();
  });
});

describe('Patient detail · Notes tab', () => {
  const noteCard = () => screen.getByRole('region', { name: 'Clinical note' });
  const previous = () => screen.getByRole('region', { name: 'Previous notes' });
  const recommendation = () => screen.getByRole('region', { name: 'Latest AI recommendation' });

  it('latest check with a note: ready recommendation + disclaimer, saved note, previous notes (N1)', async () => {
    renderScreen('p-aisyah', { search: 'tab=notes' });
    await waitFor(() => expect(textOf(recommendation())).toContain('Foam dressing'));
    expect(textOf(recommendation())).toContain(
      'Suited to moderate fluid and mostly healthy tissue.',
    );
    expect(textOf(recommendation())).toContain('AI-generated. Review before advising the patient.');
    expect(textOf(noteCard())).toContain('Keep the foam dressing; change it daily.');
    expect(textOf(noteCard())).toContain('The patient can see this note in their app.');
    expect(textOf(noteCard())).toContain('Signed by Dr. Aria');
    expect(textOf(noteCard())).toContain('Edited by Dr. Ben, 19 Nov 2026, 10:00 AM');
    expect(within(previous()).getAllByRole('article')).toHaveLength(2);
    expect(textOf(previous())).toContain('2 notes');
    expect(textOf(previous())).not.toMatch(/Single check note/);
  });
  it("T.I.M.E. assessment (decision 45): collapsed by default; the selected check's values when opened", async () => {
    renderScreen('p-aisyah', { search: 'tab=notes' });
    const toggle = await screen.findByRole('button', { name: 'T.I.M.E. assessment' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    const section = screen.getByRole('region', { name: 'T.I.M.E. assessment' });
    await waitFor(() =>
      expect(textOf(section)).toContain('Patient-confirmed · 2 values corrected'),
    );
    expect(textOf(section)).toContain('High (corrected)');
    expect(textOf(section)).toContain('Non-advancing (corrected)');
    expect(textOf(section)).toContain('Not infected');
    expect(
      within(section).getByRole('img', {
        name: 'Tissue: granulation 65%, slough 25%, necrotic 10%',
      }),
    ).toBeInTheDocument();
    // An older check: its own assessment, still open.
    act(() => nav.router.replace('/patients/p-aisyah?tab=notes&check=S1-4'));
    await waitFor(() => expect(textOf(section)).toMatch(/Patient-confirmed(?! ·)/));
    expect(textOf(section)).not.toContain('(corrected)');
    expect(textOf(section)).toContain('Moderate');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('T.I.M.E. assessment: a check without one says so', async () => {
    renderScreen('p-nadia', { search: 'tab=notes' });
    await userEvent.click(await screen.findByRole('button', { name: 'T.I.M.E. assessment' }));
    expect(await screen.findByText('No T.I.M.E. assessment for this check.')).toBeInTheDocument();
  });

  it('T.I.M.E. assessment: a live check keeps it open, focused and on the selected check', async () => {
    renderScreen('p-aisyah', { search: 'tab=notes' });
    const toggle = await screen.findByRole('button', { name: 'T.I.M.E. assessment' });
    await userEvent.click(toggle);
    const section = screen.getByRole('region', { name: 'T.I.M.E. assessment' });
    await waitFor(() => expect(textOf(section)).toContain('2 values corrected'));
    act(() =>
      fireSampleCheck(store.current!, new Date(NOW.getTime() + 3600_000), {
        patient: 'p-aisyah',
        site: 'Left leg',
        maskCm2: 15.9,
      }),
    );
    expect(await screen.findByText('New check from Aisyah Rahman · Left leg')).toBeInTheDocument();
    // The selection is pinned to the check on screen, not moved to the new one.
    await waitFor(() => expect(nav.state.search).toContain('check=S1-5'));
    await waitFor(() => expect(textOf(section)).toContain('2 values corrected'));
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveFocus();
  });

  it('write a note on a check without one (FR_REC_03): validation, save → Toast, saved view, review chip flips', async () => {
    renderScreen('p-aisyah', { search: 'tab=notes&check=S1-4' });
    const box = await screen.findByRole('textbox', { name: 'Note for the patient' });
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect(await screen.findByText('Write the note before saving.')).toBeInTheDocument();
    await userEvent.type(box, 'Keep it dry and covered.');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect(
      await screen.findByText('Note saved. Aisyah Rahman can now see it.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(textOf(noteCard())).toContain('Keep it dry and covered.'));
    expect(screen.queryByRole('textbox', { name: 'Note for the patient' })).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: 'Checks' }));
    await waitFor(() => expect(textOf(selectedRow())).toContain('Note added · Dr. Aria'));
  });
  it('edit the saved note (FR_REC_05): Edit opens it, Cancel returns, Save stamps "Edited by"', async () => {
    renderScreen('p-priya', { search: 'tab=notes' });
    await userEvent.click(await screen.findByRole('button', { name: 'Edit note' }));
    const box = screen.getByRole('textbox', { name: 'Note for the patient' });
    expect(box).toHaveValue('No change this week. Send another check in 7 days.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('textbox', { name: 'Note for the patient' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Edit note' }));
    const again = screen.getByRole('textbox', { name: 'Note for the patient' });
    await userEvent.clear(again);
    await userEvent.type(again, 'Better this week.');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await waitFor(() => expect(textOf(noteCard())).toMatch(/Edited by Dr\. Aria, /));
    expect(textOf(noteCard())).toContain('Better this week.');
    expect(screen.queryByRole('textbox', { name: 'Note for the patient' })).toBeNull();
  });
  it('Edit on a previous note selects that check and opens its note', async () => {
    renderScreen('p-aisyah', { search: 'tab=notes' });
    const edit = await within(
      await screen.findByRole('region', { name: 'Previous notes' }),
    ).findAllByRole('button', { name: /Edit note from/ });
    await userEvent.click(edit[0]!);
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      '/patients/p?tab=notes&site=Left+leg&check=S1-3',
      { scroll: false },
    );
    expect(await screen.findByRole('textbox', { name: 'Note for the patient' })).toHaveValue(
      'Wound edges look healthier. Keep the leg raised when sitting.',
    );
  });
  it('save fails: error banner, the text stays', async () => {
    renderScreen('p-daniel', { search: 'tab=notes', scenario: 'save-error' });
    const box = await screen.findByRole('textbox', { name: 'Note for the patient' });
    await userEvent.type(box, 'Elevate the heel.');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect(
      await screen.findByText("Couldn't save the note. Your text is still here; try again."),
    ).toBeInTheDocument();
    expect(box).toHaveValue('Elevate the heel.');
  });
  it.each([
    ['p-daniel', '', 'Suggestion withheld'],
    ['p-priya', '', 'The recommendation service is unavailable'],
    ['p-aisyah', '&site=Default+Wound', 'No recommendation yet for the latest check.'],
  ])(
    'recommendation state for %s: %s → "%s", no disclaimer (FR_REC_01/02)',
    async (id, extra, text) => {
      renderScreen(id, { search: `tab=notes${extra}` });
      await waitFor(() => expect(textOf(recommendation())).toContain(text));
      expect(textOf(recommendation())).not.toContain('Review before advising');
      expect(textOf(recommendation())).toContain('AI-generated');
    },
  );
  it('a live check while typing keeps the text and the check (FR_REC_03)', async () => {
    renderScreen('p-daniel', { search: 'tab=notes' });
    const box = await screen.findByRole('textbox', { name: 'Note for the patient' });
    const before = textOf(within(noteCard()).getByText(/Check photo:/));
    await userEvent.type(box, 'Half-written advice');
    act(() =>
      fireSampleCheck(store.current!, new Date(NOW.getTime() + 3600_000), {
        patient: 'p-daniel',
        site: 'Right heel',
      }),
    );
    expect(await screen.findByText('New check from Daniel Tan · Right heel')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Right heel \(5 checks\)/ })).toBeInTheDocument(),
    );
    expect(screen.getByRole('textbox', { name: 'Note for the patient' })).toHaveValue(
      'Half-written advice',
    );
    expect(textOf(within(noteCard()).getByText(/Check photo:/))).toBe(before);
  });
});

describe('Patient detail · unsaved note guard (owner rule: never drop note text silently)', () => {
  const dialog = () => screen.queryByRole('alertdialog', { name: 'Discard unsaved note?' });
  async function typeNote(id: string, search: string, text = 'Half-written advice') {
    renderScreen(id, { search });
    const box = await screen.findByRole('textbox', { name: 'Note for the patient' });
    await userEvent.type(box, text);
    nav.router.replace.mockClear();
    return box;
  }

  it('no unsaved text: switching tab just switches', async () => {
    renderScreen('p-daniel', { search: 'tab=notes' });
    await screen.findByRole('textbox', { name: 'Note for the patient' });
    await userEvent.click(screen.getByRole('tab', { name: 'Progress' }));
    expect(dialog()).toBeNull();
    expect(nav.router.replace).toHaveBeenLastCalledWith('/patients/p?tab=progress', {
      scroll: false,
    });
  });
  it('switching tab: asks; Keep editing keeps the text; Discard switches', async () => {
    const box = await typeNote('p-daniel', 'tab=notes');
    await userEvent.click(screen.getByRole('tab', { name: 'Progress' }));
    expect(dialog()).toBeInTheDocument();
    expect(nav.router.replace).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(dialog()).toBeNull();
    expect(box).toHaveValue('Half-written advice');
    await userEvent.click(screen.getByRole('tab', { name: 'Progress' }));
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(nav.router.replace).toHaveBeenLastCalledWith('/patients/p?tab=progress', {
      scroll: false,
    });
    expect(await screen.findByRole('region', { name: 'Progress summary' })).toBeInTheDocument();
  });
  it('switching wound site: asks first', async () => {
    await typeNote('p-aisyah', 'tab=notes&check=S1-4');
    await userEvent.click(screen.getByRole('radio', { name: 'Unnamed wound (2 checks)' }));
    expect(dialog()).toBeInTheDocument();
    expect(nav.router.replace).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(nav.router.replace).toHaveBeenLastCalledWith(
      '/patients/p?tab=notes&site=Default+Wound',
      { scroll: false },
    );
  });
  it('editing another note: asks first, then opens that note', async () => {
    await typeNote('p-aisyah', 'tab=notes&check=S1-4');
    const [edit] = within(screen.getByRole('region', { name: 'Previous notes' })).getAllByRole(
      'button',
      {
        name: /Edit note from/,
      },
    );
    await userEvent.click(edit!);
    expect(dialog()).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(await screen.findByRole('textbox', { name: 'Note for the patient' })).toHaveValue(
      'Keep the foam dressing; change it daily.',
    );
  });
  it("the live Toast's View: asks first", async () => {
    await typeNote('p-daniel', 'tab=notes');
    act(() =>
      fireSampleCheck(store.current!, new Date(NOW.getTime() + 3600_000), {
        patient: 'p-daniel',
        site: 'Right heel',
      }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'View' }));
    expect(dialog()).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Note for the patient' })).toHaveValue(
      'Half-written advice',
    );
  });
  it('a link that leaves the screen (breadcrumb "Patients"): asks, Discard navigates', async () => {
    await typeNote('p-daniel', 'tab=notes');
    await userEvent.click(screen.getByRole('link', { name: 'Patients' }));
    expect(dialog()).toBeInTheDocument();
    expect(nav.router.push).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(nav.router.push).toHaveBeenCalledWith('/patients');
  });
  it('Sign out (the shell calls guardedLeave): asks, Discard proceeds', async () => {
    await typeNote('p-daniel', 'tab=notes');
    const signOut = vi.fn();
    act(() => guardedLeave(signOut));
    expect(dialog()).toBeInTheDocument();
    expect(signOut).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });
  it('closing the browser tab: beforeunload is cancelled only while text is unsaved', async () => {
    const box = await typeNote('p-daniel', 'tab=notes');
    const unload = () => {
      const e = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(unload()).toBe(true);
    await userEvent.clear(box);
    await waitFor(() => expect(unload()).toBe(false));
    const signOut = vi.fn();
    guardedLeave(signOut);
    expect(signOut).toHaveBeenCalledTimes(1); // no guard once clean
  });
});

describe('Patient detail · note drafts survive Back/Forward (plan §3 decision 37)', () => {
  it('leaving without the guard (browser Back) then returning restores the text with a notice', async () => {
    const view = renderScreen('p-daniel', { search: 'tab=notes' });
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Note for the patient' }),
      'Half-written',
    );
    view.unmount(); // Back: the screen goes away without asking
    expect(readDraft('S2-3')).toBe('Half-written');
    renderScreen('p-daniel', { search: 'tab=notes' });
    expect(await screen.findByRole('textbox', { name: 'Note for the patient' })).toHaveValue(
      'Half-written',
    );
    expect(screen.getByText('Unsaved draft restored.')).toBeInTheDocument();
  });
  it('a draft of an edit to a saved note reopens the editor with the draft', async () => {
    const view = renderScreen('p-priya', { search: 'tab=notes' });
    await userEvent.click(await screen.findByRole('button', { name: 'Edit note' }));
    const box = screen.getByRole('textbox', { name: 'Note for the patient' });
    await userEvent.type(box, ' More.');
    view.unmount();
    renderScreen('p-priya', { search: 'tab=notes' });
    expect(await screen.findByRole('textbox', { name: 'Note for the patient' })).toHaveValue(
      'No change this week. Send another check in 7 days. More.',
    );
  });
  it('saving clears the draft', async () => {
    renderScreen('p-daniel', { search: 'tab=notes' });
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Note for the patient' }),
      'Done.',
    );
    await waitFor(() => expect(readDraft('S2-3')).toBe('Done.'));
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await screen.findByText('Note saved. Daniel Tan can now see it.');
    expect(readDraft('S2-3')).toBeNull();
  });
  it('Discard clears the draft', async () => {
    renderScreen('p-daniel', { search: 'tab=notes' });
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Note for the patient' }),
      'Gone.',
    );
    await waitFor(() => expect(readDraft('S2-3')).toBe('Gone.'));
    await userEvent.click(screen.getByRole('tab', { name: 'Progress' }));
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    await screen.findByRole('region', { name: 'Progress summary' });
    expect(readDraft('S2-3')).toBeNull();
  });
  it('Cancel clears the draft; clearing the text removes it', async () => {
    renderScreen('p-daniel', { search: 'tab=notes' });
    const box = await screen.findByRole('textbox', { name: 'Note for the patient' });
    await userEvent.type(box, 'Oops');
    await waitFor(() => expect(readDraft('S2-3')).toBe('Oops'));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(readDraft('S2-3')).toBeNull();
  });
});

describe('Patient detail · live notes (realtime on doctor_notes)', () => {
  const editBy = (editorId: string) => {
    const note = store.current!.notes.find((n) => n.id === 'n-1')!;
    note.body = 'Edited by a colleague.';
    note.updated_by = editorId;
    emitLiveEvent({
      kind: 'note-changed',
      noteId: 'n-1',
      checkId: 'S1-5',
      patientId: 'p-aisyah',
      editorId,
    });
  };

  it("another doctor's edit: Toast, refreshed in place; the text being written stays", async () => {
    renderScreen('p-aisyah', { search: 'tab=notes&check=S1-4' });
    const box = await screen.findByRole('textbox', { name: 'Note for the patient' });
    await userEvent.type(box, 'Half-written note');
    nav.router.replace.mockClear();
    act(() => editBy('d-ben'));
    expect(await screen.findByText('Note updated: Aisyah Rahman')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Edited by a colleague.')).toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: 'Note for the patient' })).toHaveValue(
      'Half-written note',
    );
    expect(box).toHaveFocus();
    expect(nav.router.replace).not.toHaveBeenCalled();
  });

  it('own save or another patient: no Toast', async () => {
    renderScreen('p-aisyah', { search: 'tab=notes&check=S1-4' });
    await screen.findByRole('textbox', { name: 'Note for the patient' });
    act(() => editBy('d-aria'));
    act(() =>
      emitLiveEvent({
        kind: 'note-changed',
        noteId: 'x',
        checkId: 'x',
        patientId: 'p-daniel',
        editorId: 'd-ben',
      }),
    );
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByText(/Note updated/)).toBeNull();
  });
});
