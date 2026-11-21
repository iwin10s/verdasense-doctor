import { render, screen, within } from '@testing-library/react';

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
      'TextField',
      'AuthLayout',
      'AppShell',
      'Sidebar',
      'TopBar',
      'PageHeader',
      'SearchField',
      'DataTable',
      'Pagination',
      'Toast',
      'MetricValue',
      'AreaTrendBadge',
      'ReviewChip',
      'Breadcrumbs',
      'Tabs',
      'ChipGroup',
      'ListRow',
      'SidePanel',
      'WoundThumbnail',
      'AreaDeltaChip',
      'TissueCompositionBar',
      'TissueLegend',
      'CheckListRow',
      'WoundImageFrame',
      'ImageViewer',
    ]) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument();
    }
  });

  it('shows AuthLayout as sign-in, reset and link-sent', () => {
    render(<GallerySections />);
    const block = within(screen.getByRole('region', { name: 'AuthLayout' }));
    expect(block.getAllByText('Clinician portal')).toHaveLength(3);
    expect(block.getByRole('form', { name: 'Sign in' })).toBeInTheDocument();
    expect(block.getByRole('heading', { name: 'Reset password' })).toBeInTheDocument();
    expect(block.getByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
  });
});
