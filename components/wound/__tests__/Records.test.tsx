import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { AreaDeltaChip } from '@/components/wound/AreaDeltaChip';
import { CheckListRow } from '@/components/wound/CheckListRow';
import { ImageViewer } from '@/components/wound/ImageViewer';
import { TissueCompositionBar } from '@/components/wound/TissueCompositionBar';
import { TissueLegend } from '@/components/wound/TissueLegend';
import { type ImageView, WoundImageFrame } from '@/components/wound/WoundImageFrame';
import { WoundThumbnail } from '@/components/wound/WoundThumbnail';

const IMG = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

describe('WoundThumbnail', () => {
  it('photo, missing and loading', () => {
    const { rerender } = render(<WoundThumbnail src={IMG} alt="Check photo, 14 Oct 2026" />);
    expect(screen.getByRole('img', { name: 'Check photo, 14 Oct 2026' })).toBeInTheDocument();
    rerender(<WoundThumbnail src={null} alt="Check photo, 14 Oct 2026" />);
    expect(
      screen.getByRole('img', { name: 'Check photo, 14 Oct 2026 (no photo)' }),
    ).toBeInTheDocument();
    rerender(<WoundThumbnail src={IMG} alt="x" loading />);
    expect(screen.getByTestId('thumb-loading')).toBeInTheDocument();
  });
});

describe('AreaDeltaChip', () => {
  it('smaller: arrow, amount, since, and words for screen readers', () => {
    const { container } = render(<AreaDeltaChip delta={-2.1} calibrated since="7 Oct" />);
    expect(container).toHaveTextContent('smaller by2.1 cm²since 7 Oct');
    expect(screen.getByText('smaller by')).toHaveClass('sr-only');
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('larger, approx. box, px²', () => {
    const { container, rerender } = render(<AreaDeltaChip delta={1.25} calibrated approximate />);
    expect(container).toHaveTextContent('larger byapprox. 1.3 cm²');
    rerender(<AreaDeltaChip delta={-300} calibrated={false} approximate />);
    expect(container).toHaveTextContent('smaller byapprox. 300 px²');
  });
  it('rounds to no change', () => {
    const { container } = render(<AreaDeltaChip delta={0.04} calibrated since="7 Oct" />);
    expect(container).toHaveTextContent('no changeNo changesince 7 Oct');
  });
});

describe('TissueCompositionBar', () => {
  it('segments without text and an accessible summary summing to 100', () => {
    const { container } = render(
      <TissueCompositionBar tissue={{ granulation: 0.653, slough: 0.25, necrotic: 0.097 }} />,
    );
    const bar = screen.getByRole('img');
    expect(bar).toHaveAccessibleName('Tissue: granulation 65%, slough 25%, necrotic 10%');
    expect(container.querySelectorAll('[data-tissue]')).toHaveLength(3);
    expect(container.querySelector('[data-tissue] text')).toBeNull();
    expect(bar.textContent).toBe('');
  });
  it.each([
    ['null', null],
    ['all zero', { granulation: 0, slough: 0, necrotic: 0 }],
    ['NaN and negative only', { granulation: Number.NaN, slough: -0.2, necrotic: 0 }],
  ])('%s → the not-available line, not an empty bar', (_, tissue) => {
    render(<TissueCompositionBar tissue={tissue} />);
    expect(screen.getByText('Tissue breakdown unavailable for this check.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });
  it('NaN or negative shares count as 0 in both the widths and the summary', () => {
    const { container } = render(
      <TissueCompositionBar tissue={{ granulation: 0.6, slough: Number.NaN, necrotic: -0.1 }} />,
    );
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Tissue: granulation 100%, slough 0%, necrotic 0%',
    );
    const widths = [...container.querySelectorAll('[data-tissue]')].map((r) =>
      Number(r.getAttribute('width')),
    );
    expect(widths).toEqual([100, 0, 0]);
  });
});

describe('TissueLegend', () => {
  it('labels with whole percentages that sum to 100', () => {
    const { container } = render(
      <TissueLegend tissue={{ granulation: 1, slough: 1, necrotic: 1 }} />,
    );
    expect(container).toHaveTextContent('Granulation34%Slough33%Necrotic33%');
  });
  it('labels only', () => {
    const { container } = render(<TissueLegend withPercentages={false} />);
    expect(container).toHaveTextContent('GranulationSloughNecrotic');
    expect(container).not.toHaveTextContent('%');
  });
});

describe('CheckListRow', () => {
  it('thumbnail: loading while its image is on the way, missing only when there is none', () => {
    const row = (props: { thumbnailLoading?: boolean }) => (
      <CheckListRow
        date="14 Oct 2026"
        area="18.4 cm²"
        thumbnailSrc={null}
        review={{ status: 'awaitingReview', doctorName: null }}
        {...props}
      />
    );
    const { rerender } = render(row({ thumbnailLoading: true }));
    expect(screen.getByTestId('thumb-loading')).toBeInTheDocument();
    rerender(row({}));
    expect(screen.queryByTestId('thumb-loading')).toBeNull();
  });
  it('shows the check and selects on click', async () => {
    const onSelect = vi.fn();
    render(
      <CheckListRow
        date="14 Oct 2026"
        time="10:12 AM"
        area="18.4 cm²"
        thumbnailSrc={IMG}
        review={{ status: 'noteAdded', doctorName: 'Dr. Aria' }}
        tissueSummary="Granulation 65%"
        delta={<AreaDeltaChip delta={-2.1} calibrated since="7 Oct" />}
        onSelect={onSelect}
      />,
    );
    const row = screen.getByRole('button');
    expect(row).toHaveTextContent('14 Oct 2026');
    expect(row).toHaveTextContent('Granulation 65%');
    expect(row).toHaveTextContent('Note added · Dr. Aria');
    await userEvent.click(row);
    expect(onSelect).toHaveBeenCalledOnce();
  });
  it('selected is aria-current; optional parts hide', () => {
    render(
      <CheckListRow
        date="7 Oct 2026"
        area="—"
        thumbnailSrc={null}
        review={{ status: 'awaitingReview' }}
        selected
        compact
      />,
    );
    expect(screen.getByText('7 Oct 2026').closest('[aria-current]')).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.queryByText(/Granulation/)).toBeNull();
    expect(screen.getByText('Awaiting review')).toBeInTheDocument();
  });
});

function FrameHarness({ images }: { images: Partial<Record<ImageView, string | null>> }) {
  const [view, setView] = useState<ImageView>('photo');
  return (
    <WoundImageFrame
      images={images}
      view={view}
      onViewChange={setView}
      alt="Check photo, 14 Oct 2026"
      onZoom={() => {}}
    />
  );
}

describe('WoundImageFrame', () => {
  it('views without an image are shown disabled; the others switch', async () => {
    render(<FrameHarness images={{ photo: IMG, outline: IMG, tissueMap: null }} />);
    expect(
      screen.getByRole('img', { name: 'Check photo, 14 Oct 2026 (Photo)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Tissue map' })).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: 'Outline' }));
    expect(screen.getByRole('radio', { name: 'Outline' })).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('img', { name: 'Check photo, 14 Oct 2026 (Outline)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom image' })).toBeInTheDocument();
  });
  it('photo only: Outline and Tissue map disabled; missing photo: a labelled placeholder, no chips, no zoom', () => {
    const { rerender } = render(<FrameHarness images={{ photo: IMG }} />);
    expect(screen.getByRole('radio', { name: 'Photo' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: 'Outline' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Tissue map' })).toBeDisabled();
    rerender(<FrameHarness images={{}} />);
    expect(screen.getByText('Photo unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Zoom image' })).toBeNull();
  });
  it('error: a failed image shows a labelled placeholder and no zoom', () => {
    render(<FrameHarness images={{ photo: IMG, outline: IMG }} />);
    fireEvent.error(screen.getByRole('img', { name: 'Check photo, 14 Oct 2026 (Photo)' }));
    expect(
      screen.getByRole('img', { name: "Check photo, 14 Oct 2026 (couldn't load)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Photo couldn't load")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Zoom image' })).toBeNull();
  });
  it('view chips: one Tab stop, arrow keys move and select', async () => {
    render(<FrameHarness images={{ photo: IMG, outline: IMG, tissueMap: IMG }} />);
    expect(screen.getByRole('radio', { name: 'Photo' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: 'Outline' })).toHaveAttribute('tabindex', '-1');
    screen.getByRole('radio', { name: 'Photo' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Outline' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Outline' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Tissue map' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });
  it('loading', () => {
    render(
      <WoundImageFrame
        images={{ photo: IMG }}
        view="photo"
        onViewChange={() => {}}
        alt="x"
        loading
      />,
    );
    expect(screen.getByTestId('frame-loading')).toBeInTheDocument();
  });
});

describe('ImageViewer', () => {
  it('zooms in steps, resets, and closes on Escape', async () => {
    const onClose = vi.fn();
    render(<ImageViewer open src={IMG} alt="Check photo, 14 Oct 2026" onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'Check photo, 14 Oct 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByTestId('viewer-image')).toHaveClass('h-3/2', 'w-3/2');
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveTextContent('200%');
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
    // Grows the box (scrollable to every edge), never a transform.
    expect(screen.getByTestId('viewer-image')).toHaveClass('h-2/1', 'w-2/1');
    expect(screen.getByTestId('viewer-image').className).not.toMatch(/scale|origin/);
    expect(screen.getByTestId('viewer-scroll')).toHaveClass('overflow-auto');
    // The disabled button had focus: it moved to Reset, inside the dialog.
    expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Reset zoom' }));
    expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveTextContent('100%');
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
  it('focus stays inside when it ends up outside the dialog', async () => {
    render(<ImageViewer open src={IMG} alt="Check photo" onClose={() => {}} />);
    (document.activeElement as HTMLElement).blur();
    expect(document.body).toHaveFocus();
    await userEvent.tab();
    // First enabled control (Zoom out is disabled at 100%).
    expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveFocus();
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
  });
  it('closed renders nothing', () => {
    render(<ImageViewer open={false} src={IMG} alt="x" onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
