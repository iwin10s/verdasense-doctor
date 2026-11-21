import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  AI_DISCLAIMER,
  AiRecommendationCard,
  BLOCKED_MESSAGE,
  BLOCKED_TITLE,
  FAILED_MESSAGE,
  FAILED_TITLE,
  NO_RECOMMENDATION,
} from '@/components/wound/AiRecommendationCard';
import { DoctorNoteCard, NOTE_COLLAPSE_CHARS } from '@/components/wound/DoctorNoteCard';
import { formatDate, formatDateTime } from '@/lib/format';

const IMG = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
// Built with lib/format (U+00A0 inside dates and times), as screens will pass them.
const NOTED_AT = formatDateTime(new Date(Date.UTC(2026, 9, 7, 3, 30)));
const NOTED_DAY = formatDate(new Date(Date.UTC(2026, 9, 7, 3, 30)));
const EDITED_DAY = formatDate(new Date(Date.UTC(2026, 9, 8, 2)));
const CHECK_DAY = formatDate(new Date(Date.UTC(2026, 9, 14, 2, 12)));
const exact = { normalizer: (x: string) => x };

describe('DoctorNoteCard', () => {
  it('header, body, edited line and Edit action', async () => {
    const onEdit = vi.fn();
    render(
      <DoctorNoteCard
        text="Continue daily foam dressing changes."
        notedAt={NOTED_AT}
        author="Dr. Aria"
        checkDate={NOTED_DAY}
        area="20.5 cm²"
        editedBy="Dr. Ben"
        editedAt={EDITED_DAY}
        thumbnailSrc={IMG}
        onEdit={onEdit}
      />,
    );
    const card = screen.getByRole('article');
    expect(NOTED_AT).toContain(' ');
    expect(card.textContent).toContain(NOTED_AT);
    expect(card.textContent).toContain('· Dr. Aria');
    expect(card.textContent).toContain(`Check: ${NOTED_DAY}`);
    expect(card.textContent).toContain('20.5 cm²');
    expect(card.textContent).toContain(`Edited by Dr. Ben · ${EDITED_DAY}`);
    expect(
      screen.getByRole('img', { name: `Check photo, ${NOTED_DAY}`, ...exact }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: `Edit note from ${NOTED_AT}`, ...exact }),
    );
    expect(onEdit).toHaveBeenCalledOnce();
  });
  it('missing values hide their parts; no Edit without a handler', () => {
    render(<DoctorNoteCard text="Short note." />);
    const card = screen.getByRole('article');
    expect(card.textContent).toBe('Short note.');
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
  });
  it('author without a date: no leading separator', () => {
    render(<DoctorNoteCard text="x" author="Dr. Aria" />);
    expect(screen.getByText('Dr. Aria').textContent).toBe('Dr. Aria');
    expect(screen.getByRole('article').textContent).not.toContain('·');
  });
  it('edited without a name: "Edited · <date>"', () => {
    render(<DoctorNoteCard text="x" editedAt={EDITED_DAY} />);
    expect(screen.getByText(/Edited/).textContent).toBe(`Edited · ${EDITED_DAY}`);
  });
  it('long notes clamp to two lines with Show more / Show less', async () => {
    const long = 'a'.repeat(NOTE_COLLAPSE_CHARS + 1);
    render(<DoctorNoteCard text={long} />);
    const body = screen.getByText(long);
    expect(body).toHaveClass('line-clamp-2');
    const toggle = screen.getByRole('button', { name: 'Show more' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(body).not.toHaveClass('line-clamp-2');
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
  it('short notes have no toggle', () => {
    render(<DoctorNoteCard text={'a'.repeat(NOTE_COLLAPSE_CHARS)} />);
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });
});

describe('AiRecommendationCard', () => {
  const ready = {
    state: 'ready' as const,
    checkDate: CHECK_DAY,
    summary: {
      thumbnailSrc: IMG,
      area: '18.4 cm²',
      tissue: { kind: 'granulation' as const, label: '65% granulation' },
    },
    categories: ['Foam dressing'],
    reason: 'Suited to moderate fluid and mostly healthy tissue.',
    cautions: ['Change if soaked through.'],
    sources: [{ ref: '1', title: 'Demo wound-care guideline', section: 'Dressings' }],
  };
  it('ready: summary, dressing, reason, cautions, sources and the disclaimer', () => {
    render(<AiRecommendationCard {...ready} />);
    const card = screen.getByRole('region', { name: 'Latest AI recommendation' });
    expect(card.textContent).toContain(`Check: ${CHECK_DAY}`);
    expect(card).toHaveTextContent('AI-generated');
    expect(card).toHaveTextContent('18.4 cm²');
    expect(screen.getByText('65% granulation')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recommended dressing' })).toBeInTheDocument();
    expect(card).toHaveTextContent('Foam dressing');
    expect(card).toHaveTextContent('Suited to moderate fluid');
    expect(card).toHaveTextContent('Change if soaked through.');
    expect(screen.getByRole('heading', { name: 'Sources (1)' })).toBeInTheDocument();
    expect(card).toHaveTextContent('[1] Demo wound-care guideline · Dressings');
    expect(screen.getByText(AI_DISCLAIMER)).toBeInTheDocument();
  });
  it('the tissue colour dot always sits next to its text label', () => {
    render(<AiRecommendationCard {...ready} />);
    expect(
      screen.getByText('65% granulation').querySelector('.bg-tissue-granulation'),
    ).not.toBeNull();
  });
  it('optional sections hide when empty', () => {
    render(<AiRecommendationCard state="ready" categories={['Foam dressing']} />);
    expect(screen.queryByRole('heading', { name: 'Clinical reason' })).toBeNull();
    expect(screen.queryByRole('heading', { name: /Sources/ })).toBeNull();
    expect(screen.queryByText(/Check:/)).toBeNull();
    expect(screen.getByText(AI_DISCLAIMER)).toBeInTheDocument();
  });
  it('none: the empty message', () => {
    render(<AiRecommendationCard state="none" checkDate={CHECK_DAY} />);
    expect(screen.getByText(NO_RECOMMENDATION)).toBeInTheDocument();
  });
  it('blocked: "Suggestion withheld" with a calm reason, no dressing shown', () => {
    render(
      <AiRecommendationCard state="blocked" checkDate={CHECK_DAY} categories={['Foam dressing']} />,
    );
    expect(screen.getByRole('heading', { name: BLOCKED_TITLE })).toBeInTheDocument();
    expect(screen.getByText(BLOCKED_MESSAGE)).toBeInTheDocument();
    expect(screen.queryByText('Foam dressing')).toBeNull();
  });
  it('failed: service message, Try again only with a handler', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<AiRecommendationCard state="failed" onRetry={onRetry} />);
    expect(screen.getByRole('heading', { name: FAILED_TITLE })).toBeInTheDocument();
    expect(screen.getByText(FAILED_MESSAGE)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(<AiRecommendationCard state="failed" />);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
  it('loading: busy with skeletons', () => {
    render(<AiRecommendationCard state="loading" />);
    expect(screen.getByRole('region', { name: 'Latest AI recommendation' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
  });
  it.each([
    ['ready', true],
    ['none', false],
    ['blocked', false],
    ['failed', false],
    ['loading', false],
  ] as const)('FR_REC_02: %s shows the recommendation and disclaimer: %s', (state, shown) => {
    render(<AiRecommendationCard state={state} categories={['Foam dressing']} />);
    expect(screen.queryByText(AI_DISCLAIMER) !== null).toBe(shown);
    expect(screen.queryByText('Foam dressing') !== null).toBe(shown);
  });
  it('every state is labelled AI-generated', () => {
    for (const state of ['ready', 'none', 'blocked', 'failed', 'loading'] as const) {
      const { unmount } = render(<AiRecommendationCard state={state} />);
      expect(screen.getByText('AI-generated')).toBeInTheDocument();
      unmount();
    }
  });
});
