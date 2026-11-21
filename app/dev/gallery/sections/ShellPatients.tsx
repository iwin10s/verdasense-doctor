'use client';

import { CalendarDays, ChevronRight, Users } from 'lucide-react';
import { useState } from 'react';

import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import {
  AppShell,
  AreaTrendBadge,
  Avatar,
  Button,
  type Column,
  DataTable,
  MetricValue,
  PageHeader,
  Pagination,
  ReviewChip,
  SearchField,
  Sidebar,
  StateView,
  TopBar,
  useToast,
} from '@/components';
import { formatDate, formatDayMonth } from '@/lib/format';
import type { MeasuredAreaTrend } from '@/lib/measurement';
import { colors } from '@/styles/tokens';

const nav = (active: string) => [
  { label: 'Patients', href: '#patients', icon: Users, active: active === 'patients' },
  {
    label: 'Appointments',
    href: '#appointments',
    icon: CalendarDays,
    active: active === 'appointments',
  },
];

// Neutral placeholder logo (the real one is the owner's public/logo.svg),
// coloured from the tokens.
const SAMPLE_LOGO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="${colors.primary}"/><path d="M16 8v16M8 16h16" stroke="${colors['on-primary']}" stroke-width="4"/></svg>`,
  );

type Row = {
  id: string;
  name: string;
  initials: string;
  sites: string;
  area: number;
  date: string;
  trend: MeasuredAreaTrend;
  note: boolean;
};

// Neutral demo rows (sample data lives only in app/dev).
// Dates come from lib/format (Malaysia time, U+00A0 inside dates), as on screens.
const NOW = new Date(Date.UTC(2026, 10, 20, 1));
const TOMORROW = new Date(Date.UTC(2026, 10, 21, 1));
const LAST = formatDate(NOW);

const ROWS: Row[] = [
  {
    id: 'p1',
    name: 'Aisyah Rahman',
    initials: 'AR',
    sites: 'Left leg',
    area: 16.8,
    date: LAST,
    trend: 'decreasing',
    note: true,
  },
  {
    id: 'p2',
    name: 'Daniel Tan',
    initials: 'DT',
    sites: 'Right heel',
    area: 11.2,
    date: LAST,
    trend: 'increasing',
    note: false,
  },
  {
    id: 'p3',
    name: 'Priya Nair',
    initials: 'PN',
    sites: 'Abdomen',
    area: 14.2,
    date: LAST,
    trend: 'noClearChange',
    note: true,
  },
  {
    id: 'p4',
    name: 'Lim Mei Ying',
    initials: 'LM',
    sites: 'Head',
    area: 4.2,
    date: LAST,
    trend: 'notEnoughData',
    note: false,
  },
];

const columns: Column<Row>[] = [
  {
    key: 'name',
    header: 'Name',
    cell: (r) => (
      <span className="flex items-center gap-smd">
        <Avatar size="sm" label={r.name} initials={r.initials} />
        <span className="text-label-md text-heading">{r.name}</span>
      </span>
    ),
  },
  {
    key: 'sites',
    header: 'Wounds',
    cell: (r) => <span className="text-secondary">{r.sites}</span>,
  },
  {
    key: 'area',
    header: 'Latest area',
    cell: (r) => <MetricValue size="medium" value={r.area} state="calibrated" method="mask" />,
  },
  {
    key: 'date',
    header: 'Last upload',
    cell: (r) => <span className="text-secondary">{r.date}</span>,
  },
  { key: 'trend', header: 'Wound size trend', cell: (r) => <AreaTrendBadge trend={r.trend} /> },
  {
    key: 'note',
    header: 'Note',
    cell: (r) => <ReviewChip compact status={r.note ? 'noteAdded' : 'awaitingReview'} />,
  },
  {
    key: 'go',
    header: 'Open',
    hideHeader: true,
    align: 'right',
    cell: () => <ChevronRight aria-hidden className="size-icon-sm text-disabled" />,
  },
];

function ToastDemo() {
  const show = useToast();
  return (
    <div className="flex flex-wrap gap-sm">
      <Button
        size="sm"
        onClick={() =>
          show({
            message: 'New check · Aisyah Rahman',
            tone: 'info',
            action: { label: 'View', onClick: () => {} },
          })
        }
      >
        Info toast with View
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() =>
          show({ message: 'Note saved. The patient can now see it.', tone: 'success' })
        }
      >
        Success toast
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => show({ message: "Couldn't save the note. Try again.", tone: 'error' })}
      >
        Error toast
      </Button>
    </div>
  );
}

export function ShellPatientsSection() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  return (
    <GalleryGroup title="Shell and patients">
      <GalleryBlock name="AppShell">
        <div className="h-panel w-full overflow-hidden rounded-lg border border-border">
          <AppShell
            sidebar={
              <Sidebar
                items={nav('patients')}
                doctor={{ name: 'Dr. Aria', specialty: 'Wound care', initials: 'A' }}
                onSignOut={() => {}}
              />
            }
            topBar={<TopBar title="Patients" />}
          >
            <PageHeader title="Patients" count="4 patients" />
          </AppShell>
        </div>
      </GalleryBlock>
      <GalleryBlock name="Sidebar">
        <div className="h-panel overflow-hidden rounded-lg border border-border">
          <Sidebar
            items={nav('appointments')}
            doctor={{ name: 'Dr. Ben', specialty: null, initials: 'B' }}
            logoSrc={SAMPLE_LOGO}
            onSignOut={() => {}}
          />
        </div>
        <div className="h-panel overflow-hidden rounded-lg border border-border">
          <Sidebar items={nav('patients')} doctor={{ name: null }} onSignOut={() => {}} />
        </div>
      </GalleryBlock>
      <GalleryBlock name="TopBar">
        <div className="w-full">
          <TopBar title="Appointments" />
        </div>
      </GalleryBlock>
      <GalleryBlock name="PageHeader">
        <div className="flex w-full flex-col gap-md">
          <PageHeader title="Patients" count="24 patients" />
          <PageHeader
            title="Appointments"
            actions={
              <Button size="sm" variant="secondary">
                Action
              </Button>
            }
          />
        </div>
      </GalleryBlock>
      <GalleryBlock name="SearchField">
        <SearchField
          label="Search patients"
          placeholder="Search patients by name"
          onSearch={setQuery}
        />
        <SearchField label="Search patients (prefilled)" defaultValue="Tan" onSearch={() => {}} />
        <p className="text-body-sm text-secondary">Last search: “{query}”</p>
      </GalleryBlock>
      <GalleryBlock name="DataTable">
        <div className="w-full overflow-hidden rounded-lg border border-border bg-surface">
          <DataTable
            caption="Patients"
            columns={columns}
            rows={ROWS}
            getRowKey={(r) => r.id}
            onRowClick={() => {}}
            rowLabel={(r) => `Open ${r.name}`}
          />
        </div>
        <div className="w-full overflow-hidden rounded-lg border border-border bg-surface">
          <DataTable
            caption="Patients (loading)"
            columns={columns}
            rows={[]}
            getRowKey={(r) => r.id}
            loading
            loadingRows={3}
          />
        </div>
        <div className="w-full overflow-hidden rounded-lg border border-border bg-surface">
          <DataTable
            caption="Patients (empty)"
            columns={columns}
            rows={[]}
            getRowKey={(r) => r.id}
            empty={
              <StateView
                kind="empty"
                title="No patients yet"
                message="Patients appear here once they register with your clinic."
              />
            }
          />
        </div>
        <div className="w-full overflow-hidden rounded-lg border border-border bg-surface">
          <DataTable
            caption="Grouped"
            columns={columns}
            groups={[
              { label: `Today, ${formatDayMonth(NOW)}`, rows: ROWS.slice(0, 2) },
              { label: `Tomorrow, ${formatDayMonth(TOMORROW)}`, rows: ROWS.slice(2) },
            ]}
            getRowKey={(r) => r.id}
          />
        </div>
      </GalleryBlock>
      <GalleryBlock name="Pagination">
        <div className="w-full">
          <Pagination page={page} pageSize={8} total={24} itemLabel="patients" onChange={setPage} />
        </div>
        <div className="w-full">
          <Pagination page={1} pageSize={8} total={0} itemLabel="patients" onChange={() => {}} />
        </div>
      </GalleryBlock>
      <GalleryBlock name="Toast">
        <ToastDemo />
      </GalleryBlock>
      <GalleryBlock name="MetricValue">
        <MetricValue label="Wound area" value={16.8} state="calibrated" method="mask" />
        <MetricValue label="Wound area" value={13} state="calibrated" method="box" />
        <MetricValue label="Wound area" value={11440} state="uncalibrated" method="box" />
        <MetricValue label="Wound area" value={null} state="notAvailable" method="mask" />
        <MetricValue size="medium" value={6} state="calibrated" method="mask" />
      </GalleryBlock>
      <GalleryBlock name="AreaTrendBadge">
        <AreaTrendBadge trend="decreasing" />
        <AreaTrendBadge trend="noClearChange" />
        <AreaTrendBadge trend="increasing" />
        <AreaTrendBadge trend="notEnoughData" />
      </GalleryBlock>
      <GalleryBlock name="ReviewChip">
        <ReviewChip status="awaitingReview" />
        <ReviewChip status="noteAdded" doctorName="Dr. Aria" />
        <ReviewChip status="noteAdded" doctorName={null} />
        <ReviewChip status="noteAdded" compact />
        <ReviewChip status="awaitingReview" compact />
      </GalleryBlock>
    </GalleryGroup>
  );
}
