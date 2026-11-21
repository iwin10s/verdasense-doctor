import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CalendarDays, Users } from 'lucide-react';

import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';

const items = [
  { label: 'Patients', href: '/patients', icon: Users, active: true },
  { label: 'Appointments', href: '/appointments', icon: CalendarDays },
];

describe('Sidebar', () => {
  it('marks the active item and labels Sign out', async () => {
    const onSignOut = vi.fn();
    render(
      <Sidebar
        items={items}
        doctor={{ name: 'Dr. Aria', specialty: 'Wound care', initials: 'A' }}
        onSignOut={onSignOut}
      />,
    );
    expect(screen.getByRole('link', { name: 'Patients' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Appointments' })).not.toHaveAttribute('aria-current');
    expect(screen.getByText('Wound care')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
  it('hides the name and specialty lines when missing', () => {
    render(<Sidebar items={items} doctor={{ name: null, specialty: null }} onSignOut={() => {}} />);
    expect(screen.getByRole('img', { name: 'Signed-in doctor' })).toBeInTheDocument();
    expect(screen.queryByText('Wound care')).toBeNull();
  });
  it('never says HealingVision', () => {
    const { container } = render(
      <Sidebar items={items} doctor={{ name: 'Dr. Aria' }} onSignOut={() => {}} />,
    );
    expect(container.textContent).toContain('VerdaSense Clinic');
    expect(container.textContent).not.toMatch(/HealingVision/i);
  });
});

describe('AppShell, TopBar, PageHeader', () => {
  it('lays out sidebar, top bar and main content', () => {
    render(
      <AppShell sidebar={<nav aria-label="Main" />} topBar={<TopBar title="Patients" />}>
        <PageHeader
          title="Patients"
          count="24 patients"
          actions={<button type="button">Act</button>}
        />
      </AppShell>,
    );
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toHaveTextContent('Patients');
    expect(screen.getByRole('heading', { level: 1, name: 'Patients' })).toBeInTheDocument();
    expect(screen.getByText('24 patients')).toBeInTheDocument();
  });
  it('PageHeader count can be a node (e.g. a skeleton while loading)', () => {
    render(<PageHeader title="Patients" count={<span data-testid="count-skeleton" />} />);
    expect(screen.getByTestId('count-skeleton')).toBeInTheDocument();
  });
  it('Sidebar shows a decorative logo only when given one', () => {
    const { container, rerender } = render(
      <Sidebar
        items={items}
        doctor={{ name: 'Dr. Aria' }}
        onSignOut={() => {}}
        logoSrc="/logo/logo.webp"
      />,
    );
    expect(container.querySelector('img[src="/logo/logo.webp"]')).toHaveAttribute('alt', '');
    rerender(<Sidebar items={items} doctor={{ name: 'Dr. Aria' }} onSignOut={() => {}} />);
    expect(container.querySelector('img[src="/logo/logo.webp"]')).toBeNull();
    expect(container.textContent).toContain('VerdaSense Clinic');
  });
});
