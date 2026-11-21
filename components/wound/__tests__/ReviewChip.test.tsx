import { render, screen } from '@testing-library/react';

import { ReviewChip } from '@/components/wound/ReviewChip';

describe('ReviewChip', () => {
  it('awaiting review', () => {
    render(<ReviewChip status="awaitingReview" />);
    expect(screen.getByText('Awaiting review')).toBeInTheDocument();
  });
  it('note added, with and without a doctor name', () => {
    const { rerender } = render(<ReviewChip status="noteAdded" doctorName="Dr. Aria" />);
    expect(screen.getByText('Note added · Dr. Aria')).toBeInTheDocument();
    rerender(<ReviewChip status="noteAdded" doctorName={null} />);
    expect(screen.getByText('Note added')).toBeInTheDocument();
  });
  it('compact roster form: "Added" chip or plain "None"', () => {
    const { rerender } = render(<ReviewChip status="noteAdded" compact />);
    expect(screen.getByText('Added')).toBeInTheDocument();
    rerender(<ReviewChip status="awaitingReview" compact />);
    expect(screen.getByText('None')).toBeInTheDocument();
  });
});
