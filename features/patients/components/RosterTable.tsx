'use client';

/** The roster table (Stitch "Patients"): presentational over RosterRow values. */
import { ChevronRight } from 'lucide-react';

import { AreaTrendBadge, Avatar, type Column, DataTable, ReviewChip, Skeleton } from '@/components';
import { patientsCopy } from '@/features/patients/copy';
import type { RosterRow } from '@/features/patients/roster';

const { columns: c } = patientsCopy;

const COLUMNS: Column<RosterRow>[] = [
  {
    key: 'name',
    header: c.name,
    // Stitch "Patients – Loading": an avatar circle and two lines.
    loadingCell: () => (
      <span className="flex items-center gap-smd">
        <Skeleton shape="circle" />
        <span className="flex flex-1 flex-col gap-xs">
          <Skeleton shape="text" />
          <Skeleton shape="text" className="w-thumb-md" />
        </span>
      </span>
    ),
    cell: (r) => (
      <span className="flex items-center gap-smd">
        <Avatar size="sm" label={r.name ?? patientsCopy.unnamedPatient} initials={r.initials} />
        <span className="text-body-md font-semibold text-heading">
          {r.name ?? patientsCopy.unnamedPatient}
        </span>
      </span>
    ),
  },
  {
    key: 'wounds',
    header: c.wounds,
    cell: (r) => <span className="text-secondary">{r.sites}</span>,
  },
  {
    key: 'area',
    header: c.area,
    cell: (r) => <span className="text-label-md text-body">{r.area}</span>,
  },
  {
    key: 'lastUpload',
    header: c.lastUpload,
    cell: (r) => <span className="whitespace-nowrap text-secondary">{r.lastUploadText}</span>,
  },
  {
    key: 'trend',
    header: c.trend,
    // May wrap at narrow widths (1024px) so the table fits without scrolling.
    cell: (r) => <AreaTrendBadge trend={r.trend} className="whitespace-normal" />,
  },
  {
    key: 'note',
    header: c.note,
    cell: (r) => <ReviewChip compact status={r.noteAdded ? 'noteAdded' : 'awaitingReview'} />,
  },
  {
    key: 'open',
    header: c.open,
    hideHeader: true,
    align: 'right',
    cell: () => <ChevronRight aria-hidden className="inline size-icon-sm text-disabled" />,
  },
];

export interface RosterTableProps {
  rows: readonly RosterRow[];
  loading?: boolean;
  onOpen: (id: string) => void;
}

export function RosterTable({ rows, loading = false, onOpen }: RosterTableProps) {
  return (
    <DataTable
      caption={patientsCopy.tableCaption}
      columns={COLUMNS}
      rows={rows}
      getRowKey={(r) => r.id}
      onRowClick={(r) => onOpen(r.id)}
      rowLabel={(r) => patientsCopy.openRow(r.name ?? patientsCopy.unnamedPatient)}
      loading={loading}
      loadingRows={6}
    />
  );
}
