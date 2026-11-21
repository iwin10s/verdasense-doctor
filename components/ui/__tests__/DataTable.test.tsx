import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type Column, DataTable } from '@/components/ui/DataTable';

type Row = { id: string; name: string; area: string };
const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', cell: (r) => r.name },
  { key: 'area', header: 'Latest area', cell: (r) => r.area, align: 'right' },
];
const rows: Row[] = [
  { id: '1', name: 'Aisyah Rahman', area: '16.8 cm²' },
  { id: '2', name: 'Daniel Tan', area: '11.2 cm²' },
];

describe('DataTable', () => {
  it('renders headers and rows with a caption', () => {
    render(<DataTable caption="Patients" columns={columns} rows={rows} getRowKey={(r) => r.id} />);
    expect(screen.getByRole('table', { name: 'Patients' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Latest area' })).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });
  it('row click by mouse and keyboard', async () => {
    const onRowClick = vi.fn();
    render(
      <DataTable
        caption="Patients"
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        onRowClick={onRowClick}
        rowLabel={(r) => `Open ${r.name}`}
      />,
    );
    await userEvent.click(screen.getByRole('row', { name: 'Open Aisyah Rahman' }));
    screen.getByRole('row', { name: 'Open Daniel Tan' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(onRowClick.mock.calls.map((c) => c[0].id)).toEqual(['1', '2']);
  });
  it('loading shows skeleton rows and marks the table busy', () => {
    render(
      <DataTable
        caption="Patients"
        columns={columns}
        rows={[]}
        getRowKey={(r) => r.id}
        loading
        loadingRows={3}
      />,
    );
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByTestId('skeleton')).toHaveLength(6);
  });
  it('empty slot when there are no rows', () => {
    render(
      <DataTable
        caption="Patients"
        columns={columns}
        rows={[]}
        getRowKey={(r) => r.id}
        empty={<p>No patients yet</p>}
      />,
    );
    expect(screen.getByText('No patients yet')).toBeInTheDocument();
  });
  it('group header rows', () => {
    render(
      <DataTable
        caption="Appointments"
        columns={columns}
        groups={[{ label: 'Today, 20 Oct', rows }]}
        getRowKey={(r) => r.id}
      />,
    );
    const header = screen.getByRole('rowheader', { name: 'Today, 20 Oct' });
    expect(within(header.closest('tr')!).getByText('Today, 20 Oct')).toBeInTheDocument();
  });
  it('a column can supply its own loading placeholder', () => {
    const withCustom: Column<Row>[] = [
      { ...columns[0]!, loadingCell: () => <span data-testid="custom-loading" /> },
      columns[1]!,
    ];
    render(
      <DataTable
        caption="Patients"
        columns={withCustom}
        rows={[]}
        getRowKey={(r) => r.id}
        loading
        loadingRows={2}
      />,
    );
    expect(screen.getAllByTestId('custom-loading')).toHaveLength(2);
  });
});
