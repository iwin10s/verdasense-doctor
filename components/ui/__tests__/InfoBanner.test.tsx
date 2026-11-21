import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { InfoBanner } from '@/components/ui/InfoBanner';

describe('InfoBanner', () => {
  it.each(['info', 'success', 'warning'] as const)('tone %s is a status', (tone) => {
    render(<InfoBanner tone={tone}>Message</InfoBanner>);
    expect(screen.getByRole('status')).toHaveTextContent('Message');
  });
  it('danger is an alert, with title', () => {
    render(
      <InfoBanner tone="danger" title="Couldn't save">
        Try again.
      </InfoBanner>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't saveTry again.");
  });
  it('action calls back', async () => {
    const onClick = vi.fn();
    render(<InfoBanner action={{ label: 'View', onClick }}>New check</InfoBanner>);
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
