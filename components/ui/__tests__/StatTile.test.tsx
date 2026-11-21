import { getDefaultNormalizer, render, screen } from '@testing-library/react';

import { StatStrip, StatTile } from '@/components/ui/StatTile';
import { changeSinceLabel } from '@/lib/format';

// Built with lib/format, so the date uses U+00A0 like the screens.
const CAPTION = changeSinceLabel(
  new Date(Date.UTC(2026, 8, 16, 1)),
  new Date(Date.UTC(2026, 9, 20, 1)),
);

describe('StatTile', () => {
  it('label, value, aside and caption', () => {
    render(
      <StatTile label="Area" value="25.2 → 16.8 cm²" aside={<span>chip</span>} caption={CAPTION} />,
    );
    expect(screen.getByText('Area')).toBeInTheDocument();
    expect(screen.getByText('25.2 → 16.8 cm²')).toBeInTheDocument();
    expect(screen.getByText('chip')).toBeInTheDocument();
    expect(CAPTION).toBe('Change since 16\u00A0Sep');
    // Keep the U+00A0: the default normalizer would collapse it to a space.
    const exact = { normalizer: getDefaultNormalizer({ collapseWhitespace: false }) };
    expect(screen.getByText(CAPTION, exact)).toBeInTheDocument();
  });
  it.each([null, ''])('missing value (%j): "—" plus screen-reader text', (value) => {
    render(<StatTile label="Area" value={value} />);
    expect(screen.getByText('—')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Not available')).toHaveClass('sr-only');
  });
  it('missing caption hides its line', () => {
    const { container } = render(
      <StatTile label="Checks tracked" value="6 checks" caption={null} />,
    );
    expect(container.querySelectorAll('span')).toHaveLength(1);
  });
});

describe('StatStrip', () => {
  it('a labelled region with one cell per tile', () => {
    render(
      <StatStrip label="Summary">
        <StatTile label="A" value="1" />
        <StatTile label="B" value="2" />
        <StatTile label="C" value="3" />
      </StatStrip>,
    );
    const region = screen.getByRole('region', { name: 'Summary' });
    expect(region.children).toHaveLength(3);
  });
});
