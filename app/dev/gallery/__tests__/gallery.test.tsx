import { render, screen } from '@testing-library/react';

import { GallerySections } from '@/app/dev/gallery/GallerySections';

describe('dev gallery', () => {
  it('renders every built component with an entry', () => {
    render(<GallerySections />);
    for (const name of [
      'Button',
      'Card',
      'StatusChip',
      'Avatar',
      'Skeleton',
      'InfoBanner',
      'StateView',
      'SectionHeader',
    ]) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument();
    }
  });
});
