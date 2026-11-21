import { render, screen } from '@testing-library/react';
import { CalendarDays } from 'lucide-react';

import { Avatar } from '@/components/ui/Avatar';

describe('Avatar', () => {
  it('shows initials with an accessible name', () => {
    render(<Avatar label="Aisyah Rahman" initials="AR" />);
    expect(screen.getByRole('img', { name: 'Aisyah Rahman' })).toHaveTextContent('AR');
  });
  it('falls back to a person icon without initials or photo', () => {
    const { container } = render(<Avatar label="Unknown" initials={null} />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('shows the photo when given', () => {
    const { container } = render(<Avatar label="Demo" photoUrl="https://example.test/a.png" />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.test/a.png');
  });
  it.each(['sm', 'md', 'lg'] as const)('size %s', (size) => {
    render(<Avatar label={size} initials="AB" size={size} />);
    expect(screen.getByRole('img', { name: size })).toBeInTheDocument();
  });
  it('custom icon when there is no photo or initials (e.g. a calendar entry)', () => {
    const { container } = render(<Avatar label="Calendar event" icon={CalendarDays} />);
    expect(screen.getByRole('img', { name: 'Calendar event' })).toBeInTheDocument();
    expect(container.querySelector('.lucide-calendar-days')).not.toBeNull();
    expect(container.querySelector('.lucide-user')).toBeNull();
  });
});
