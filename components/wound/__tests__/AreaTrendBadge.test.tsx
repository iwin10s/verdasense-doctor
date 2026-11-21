import { render, screen } from '@testing-library/react';

import { AreaTrendBadge } from '@/components/wound/AreaTrendBadge';

describe('AreaTrendBadge', () => {
  it('lg: the same label and icon at the headline size (Progress summary)', () => {
    const { container } = render(<AreaTrendBadge trend="decreasing" size="lg" />);
    expect(screen.getByText('Getting smaller')).toHaveClass('text-headline-md');
    expect(container.querySelector('svg')).toHaveClass('size-icon-md');
  });
  it.each([
    ['decreasing', 'Getting smaller'],
    ['noClearChange', 'No clear change'],
    ['increasing', 'Getting larger'],
    ['notEnoughData', 'Not enough checks yet'],
  ] as const)('%s shows "%s" with an icon', (trend, label) => {
    const { container } = render(<AreaTrendBadge trend={trend} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeNull();
  });
});
