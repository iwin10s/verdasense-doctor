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
      'StatTile',
      'WoundSizeChart',
      'Dialog',
      'DoctorNoteCard',
      'AiRecommendationCard',
      'TimeAssessmentPanel',
    ]) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument();
    }
  });

  it('shows AuthLayout in all four states: sign-in, error, reset, link sent', () => {
    render(<GallerySections />);
    const block = within(screen.getByRole('region', { name: 'AuthLayout' }));
    expect(block.getAllByText('Clinician portal')).toHaveLength(4);
    expect(block.getAllByRole('form', { name: 'Sign in' })).toHaveLength(2);
    expect(block.getByText('Incorrect email or password')).toBeInTheDocument();
    expect(block.getAllByTestId('auth-illustration')).toHaveLength(4);
    expect(block.getByRole('heading', { name: 'Reset password' })).toBeInTheDocument();
    expect(block.getByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
  });
});
