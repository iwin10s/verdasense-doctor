import { render, screen } from '@testing-library/react';

import { MetricValue } from '@/components/wound/MetricValue';

describe('MetricValue', () => {
  it('mask area in cm², exact', () => {
    render(<MetricValue value={18.4} state="calibrated" method="mask" label="Wound area" />);
    expect(screen.getByText('18.4 cm²')).toBeInTheDocument();
    expect(screen.getByText('Wound area')).toBeInTheDocument();
  });
  it('box area is approx.', () => {
    render(<MetricValue value={13} state="calibrated" method="box" />);
    expect(screen.getByText('approx. 13.0 cm²')).toBeInTheDocument();
  });
  it('uncalibrated in px²', () => {
    render(<MetricValue value={11440} state="uncalibrated" method="box" size="medium" />);
    expect(screen.getByText('approx. 11,440 px²')).toBeInTheDocument();
  });
  it('not available or missing: a hidden "—" plus screen-reader text', () => {
    render(<MetricValue value={null} state="notAvailable" method="mask" />);
    expect(screen.getByText('—')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('No measurement')).toHaveClass('sr-only');
  });
});
