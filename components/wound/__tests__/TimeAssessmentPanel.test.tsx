import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import {
  NO_TIME_ASSESSMENT,
  TIME_ASSESSMENT_ERROR,
  TimeAssessmentPanel,
  type TimeAssessmentPanelProps,
  type TimeAssessmentView,
} from '@/components/wound/TimeAssessmentPanel';

const VIEW: TimeAssessmentView = {
  tissue: { granulation: 65, slough: 25, necrotic: 10 },
  infection: 'Not infected',
  moisture: 'High',
  edge: 'Non-advancing',
  assessedLine: 'Assessed 19 Nov 2026',
  confirmation: 'Patient-confirmed · 2 values corrected',
  corrected: { tissue: false, infection: false, moisture: true, edge: true },
};

/** The panel with its open state held by a parent, as on the Notes tab. */
function Harness(props: Omit<TimeAssessmentPanelProps, 'open' | 'onToggle'>) {
  const [open, setOpen] = useState(false);
  return <TimeAssessmentPanel {...props} open={open} onToggle={() => setOpen((v) => !v)} />;
}

const toggle = () => screen.getByRole('button', { name: 'T.I.M.E. assessment' });
const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ');

describe('TimeAssessmentPanel', () => {
  it('collapsed by default: a heading disclosure button, nothing shown', () => {
    render(<Harness state="ready" assessment={VIEW} />);
    expect(screen.getByRole('heading', { name: 'T.I.M.E. assessment' })).toContainElement(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    const body = document.getElementById(toggle().getAttribute('aria-controls')!)!;
    expect(body).not.toBeVisible();
    expect(screen.queryByText('Infection')).not.toBeInTheDocument();
  });

  it('opens and closes with the keyboard (Enter, Space) and the mouse', async () => {
    render(<Harness state="ready" assessment={VIEW} />);
    toggle().focus();
    await userEvent.keyboard('{Enter}');
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(toggle().getAttribute('aria-controls')!)).toBeVisible();
    await userEvent.keyboard(' ');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(toggle()).toHaveFocus();
  });

  it('ready: tissue bar and labelled legend, label: value rows, corrected marks, date and confirmation', async () => {
    render(<Harness state="ready" assessment={VIEW} />);
    await userEvent.click(toggle());
    const section = screen.getByRole('region', { name: 'T.I.M.E. assessment' });
    expect(
      within(section).getByRole('img', {
        name: 'Tissue: granulation 65%, slough 25%, necrotic 10%',
      }),
    ).toBeInTheDocument();
    // Segments carry no text; the legend names each colour.
    for (const rect of section.querySelectorAll('rect[data-tissue]'))
      expect(rect.textContent).toBe('');
    expect(text(section)).toMatch(/Granulation\s*65%/);
    expect(text(section)).toMatch(/Slough\s*25%/);
    expect(text(section)).toMatch(/Necrotic\s*10%/);
    const rows = within(section)
      .getAllByRole('term')
      .map((dt) => text(dt.parentElement!));
    expect(rows).toEqual([
      'InfectionNot infected',
      'MoistureHigh (corrected)',
      'EdgeNon-advancing (corrected)',
    ]);
    expect(text(section)).not.toMatch(/Tissue \(corrected\)/);
    expect(text(section)).toContain(
      'Assessed 19 Nov 2026 · Patient-confirmed · 2 values corrected',
    );
  });

  it('tissue marked corrected when a share was corrected', async () => {
    render(
      <Harness
        state="ready"
        assessment={{
          ...VIEW,
          corrected: { tissue: true, infection: false, moisture: false, edge: false },
        }}
      />,
    );
    await userEvent.click(toggle());
    expect(text(screen.getByRole('region', { name: 'T.I.M.E. assessment' }))).toContain(
      'Tissue (corrected)',
    );
  });

  it('empty: the no-assessment message', async () => {
    render(<Harness state="empty" />);
    await userEvent.click(toggle());
    expect(screen.getByText(NO_TIME_ASSESSMENT)).toBeInTheDocument();
  });

  it('loading: busy placeholder; error: message and Try again', async () => {
    const { unmount } = render(<Harness state="loading" />);
    await userEvent.click(toggle());
    expect(screen.getByLabelText('Loading')).toHaveAttribute('aria-busy', 'true');
    unmount();
    const onRetry = vi.fn();
    render(<Harness state="error" onRetry={onRetry} />);
    await userEvent.click(toggle());
    expect(screen.getByText(TIME_ASSESSMENT_ERROR)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
