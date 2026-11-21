import { render, screen } from '@testing-library/react';

import { Skeleton } from '@/components/ui/Skeleton';

describe('Skeleton', () => {
  it.each(['text', 'row', 'card', 'chart', 'circle'] as const)(
    'shape %s is hidden from screen readers',
    (shape) => {
      render(<Skeleton shape={shape} />);
      expect(screen.getByTestId('skeleton')).toHaveAttribute('aria-hidden', 'true');
    },
  );
});
