import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { ListRow, ListRows } from '@/components/ui/ListRow';
import { SidePanel } from '@/components/ui/SidePanel';
import { Tabs } from '@/components/ui/Tabs';

describe('Breadcrumbs', () => {
  it('links earlier parts; the last is the current page', () => {
    render(
      <Breadcrumbs
        items={[{ label: 'Patients', href: '/patients' }, { label: 'Aisyah Rahman' }]}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Patients' })).toHaveAttribute('href', '/patients');
    expect(screen.getByText('Aisyah Rahman')).toHaveAttribute('aria-current', 'page');
  });
});

function TabsHarness({ variant }: { variant?: 'underline' | 'segmented' }) {
  const [v, setV] = useState('checks');
  return (
    <Tabs
      label="Patient sections"
      variant={variant}
      value={v}
      onChange={setV}
      items={[
        { id: 'checks', label: 'Checks' },
        { id: 'progress', label: 'Progress' },
        { id: 'notes', label: 'Notes' },
      ]}
    />
  );
}

describe('Tabs', () => {
  it.each(['underline', 'segmented'] as const)(
    '%s: click and arrow keys move the selection',
    async (variant) => {
      render(<TabsHarness variant={variant} />);
      expect(screen.getByRole('tab', { name: 'Checks' })).toHaveAttribute('aria-selected', 'true');
      await userEvent.click(screen.getByRole('tab', { name: 'Progress' }));
      expect(screen.getByRole('tab', { name: 'Progress' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await userEvent.keyboard('{ArrowRight}');
      expect(screen.getByRole('tab', { name: 'Notes' })).toHaveFocus();
      expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
      await userEvent.keyboard('{ArrowRight}');
      expect(screen.getByRole('tab', { name: 'Checks' })).toHaveAttribute('aria-selected', 'true');
      await userEvent.keyboard('{End}');
      expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
      await userEvent.keyboard('{Home}{ArrowLeft}');
      expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
    },
  );
  it('only the selected tab is in the tab order', () => {
    render(<TabsHarness />);
    expect(screen.getByRole('tab', { name: 'Checks' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('tabindex', '-1');
  });
});

describe('ChipGroup', () => {
  it('single select with a non-colour marker', async () => {
    const onChange = vi.fn();
    render(
      <ChipGroup
        label="Wound"
        value="leg"
        onChange={onChange}
        options={[
          { id: 'leg', label: 'Left leg (5 checks)' },
          { id: 'head', label: 'Head (2)' },
        ]}
      />,
    );
    const leg = screen.getByRole('radio', { name: 'Left leg (5 checks)' });
    expect(leg).toHaveAttribute('aria-checked', 'true');
    // No dot; selected = filled background + semibold, not colour alone.
    expect(leg.querySelector('[aria-hidden]')).toBeNull();
    expect(leg.children).toHaveLength(0);
    expect(leg).toHaveClass('bg-primary', 'text-label-md');
    const head = screen.getByRole('radio', { name: 'Head (2)' });
    expect(head).toHaveAttribute('aria-checked', 'false');
    expect(head).toHaveClass('bg-surface', 'text-body-sm');
    expect(head).not.toHaveClass('bg-primary');
    await userEvent.click(screen.getByRole('radio', { name: 'Head (2)' }));
    expect(onChange).toHaveBeenCalledWith('head');
  });
  it('one Tab stop; arrow keys, Home and End move and select', async () => {
    function Harness() {
      const [v, setV] = useState('a');
      return (
        <ChipGroup
          label="Wound"
          value={v}
          onChange={setV}
          options={[
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' },
            { id: 'c', label: 'C' },
          ]}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByRole('radio', { name: 'A' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: 'B' })).toHaveAttribute('tabindex', '-1');
    await userEvent.tab();
    expect(screen.getByRole('radio', { name: 'A' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'B' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'B' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('radio', { name: 'C' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'A' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{ArrowUp}{Home}');
    expect(screen.getByRole('radio', { name: 'A' })).toHaveFocus();
  });
});

describe('ListRow', () => {
  it('a value can be an element (a status chip); false hides the row', () => {
    render(
      <ListRows>
        <ListRow label="Status" value={<span>Confirmed</span>} />
        <ListRow label="Hidden" value={false} />
      </ListRows>,
    );
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.queryByText('Hidden')).toBeNull();
  });
  it('shows label and value; hides the row when the value is missing', () => {
    render(
      <ListRows>
        <ListRow label="Date of birth" value="15 May 2004" />
        <ListRow label="Phone" value={null} />
        <ListRow label="Clinic" value="  " />
      </ListRows>,
    );
    expect(screen.getByText('Date of birth')).toBeInTheDocument();
    expect(screen.getByText('15 May 2004')).toBeInTheDocument();
    expect(screen.queryByText('Phone')).toBeNull();
    expect(screen.queryByText('Clinic')).toBeNull();
  });
});

function PanelHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Patient profile
      </button>
      <SidePanel open={open} title="Patient profile" onClose={() => setOpen(false)}>
        <a href="#x">First link</a>
      </SidePanel>
    </>
  );
}

describe('SidePanel', () => {
  it('closed renders nothing', () => {
    render(
      <SidePanel open={false} title="Profile" onClose={() => {}}>
        x
      </SidePanel>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('opens as a labelled modal, focuses inside, closes on Escape and returns focus', async () => {
    render(<PanelHarness />);
    const opener = screen.getByRole('button', { name: 'Patient profile' });
    await userEvent.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Patient profile' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });
  it('Tab stays inside; scrim and Close close it', async () => {
    render(<PanelHarness />);
    await userEvent.click(screen.getByRole('button', { name: 'Patient profile' }));
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'First link' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('link', { name: 'First link' })).toHaveFocus();
    fireEvent.click(screen.getByTestId('scrim'));
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Patient profile' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
