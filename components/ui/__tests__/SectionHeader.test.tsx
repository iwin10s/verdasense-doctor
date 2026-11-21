import { render, screen } from '@testing-library/react';

import { SectionHeader } from '@/components/ui/SectionHeader';

describe('SectionHeader', () => {
  it('title, overline and trailing text', () => {
    render(<SectionHeader title="Previous notes" overline="Notes" trailing="3 notes" />);
    expect(screen.getByRole('heading', { name: 'Previous notes' })).toBeInTheDocument();
    expect(screen.getByText('Notes')).toBeInTheDocument();
    expect(screen.getByText('3 notes')).toBeInTheDocument();
  });
  it('title only', () => {
    render(<SectionHeader title="Checks" as="h3" />);
    expect(screen.getByRole('heading', { level: 3, name: 'Checks' })).toBeInTheDocument();
  });
});
