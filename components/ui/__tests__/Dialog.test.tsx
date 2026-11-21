import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

function Harness({
  tone,
  dismissible = true,
}: {
  tone?: 'standard' | 'success' | 'destructive';
  dismissible?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {done && <p>Confirmed</p>}
      <Dialog
        open={open}
        tone={tone}
        title="Discard this note?"
        message="The text you wrote will be lost."
        onClose={() => setOpen(false)}
        dismissible={dismissible}
        secondaryAction={
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Keep writing
          </Button>
        }
        primaryAction={
          <Button
            variant="destructive"
            onClick={() => {
              setDone(true);
              setOpen(false);
            }}
          >
            Discard note
          </Button>
        }
      />
    </>
  );
}

describe('Dialog', () => {
  it('closed renders nothing', () => {
    render(<Dialog open={false} title="x" onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('standard: labelled, described, focus inside, Escape closes and returns focus', async () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Discard this note?' });
    expect(dialog).toHaveAccessibleDescription('The text you wrote will be lost.');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });
  it('destructive: alertdialog with the action named; actions in order Cancel then primary', async () => {
    render(<Harness tone="destructive" />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Discard this note?' });
    const buttons = [...dialog.querySelectorAll('button')].map((b) => b.textContent);
    expect(buttons.slice(-2)).toEqual(['Keep writing', 'Discard note']);
    await userEvent.click(screen.getByRole('button', { name: 'Discard note' }));
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });
  it('success: centred with a check mark', async () => {
    render(<Harness tone="success" />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog')).toHaveClass('items-center', 'text-center');
  });
  it('scrim and Close button close it; Tab stays inside', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    for (let i = 0; i < 5; i++) {
      await userEvent.tab();
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    }
    fireEvent.click(screen.getByTestId('dialog-scrim'));
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('not dismissible: no Close, Escape and scrim do nothing', async () => {
    render(<Harness dismissible={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    fireEvent.click(screen.getByTestId('dialog-scrim'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
