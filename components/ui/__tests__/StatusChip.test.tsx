import { render, screen } from '@testing-library/react';
import { Check } from 'lucide-react';

import { StatusChip } from '@/components/ui/StatusChip';

describe('StatusChip', () => {
  it.each(['success', 'warning', 'danger', 'primary', 'neutral'] as const)(
    'tone %s shows icon and label',
    (tone) => {
      const { container } = render(<StatusChip tone={tone} icon={Check} label="Confirmed" />);
      expect(screen.getByText('Confirmed')).toBeInTheDocument();
      expect(container.querySelector('svg')).not.toBeNull();
    },
  );
});
