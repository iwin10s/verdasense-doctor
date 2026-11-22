'use client';

/**
 * Appointments (FR_DAP_01–05; Stitch "Appointments", "- Past", "- Empty
 * State", "- Error State"): Upcoming / Past, rows grouped by day, the detail
 * panel. View and open appointment live in the URL (?view=past&appointment=).
 * Google Calendar sync shows only as an error (§10).
 */
import { CalendarDays, ChevronRight, RefreshCw, RotateCcw, TriangleAlert } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import {
  Avatar,
  Button,
  type Column,
  DataTable,
  PageHeader,
  StateView,
  StatusChip,
  Tabs,
} from '@/components';
import {
  AppointmentStatus,
  AppointmentType,
} from '@/features/appointments/components/AppointmentCells';
import { AppointmentPanel } from '@/features/appointments/components/AppointmentPanel';
import { appointmentsCopy as copy } from '@/features/appointments/copy';
import {
  useAppointments,
  useCalendar,
  useLiveAppointments,
} from '@/features/appointments/hooks/useAppointments';
import {
  type AppointmentEntry,
  calendarRange,
  dayGroups,
  entryDate,
  entryTime,
  entryWhen,
  mergeEntries,
  splitEntries,
} from '@/features/appointments/model';
import { fetchAppointments } from '@/features/appointments/queries';

const VIEWS = ['upcoming', 'past'] as const;
type View = (typeof VIEWS)[number];

const columns: Column<AppointmentEntry>[] = [
  {
    key: 'patient',
    header: copy.columns.patient,
    cell: (e) => (
      <span className="flex items-center gap-smd">
        <Avatar
          size="sm"
          label={e.name}
          initials={e.initials}
          photoUrl={e.photoUrl}
          icon={e.kind === 'calendar' ? CalendarDays : undefined}
        />
        <span className="text-label-md text-heading">{e.name}</span>
      </span>
    ),
  },
  {
    key: 'date',
    header: copy.columns.date,
    cell: (e) => <span className="whitespace-nowrap">{entryDate(e)}</span>,
  },
  {
    key: 'time',
    header: copy.columns.time,
    cell: (e) => <span className="whitespace-nowrap font-semibold">{entryTime(e)}</span>,
  },
  { key: 'type', header: copy.columns.type, cell: (e) => <AppointmentType entry={e} /> },
  { key: 'status', header: copy.columns.status, cell: (e) => <AppointmentStatus entry={e} /> },
  {
    key: 'details',
    header: copy.columns.details,
    hideHeader: true,
    align: 'right',
    cell: () => <ChevronRight aria-hidden className="ml-auto size-icon-md text-secondary" />,
  },
];

export function AppointmentsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const view: View = VIEWS.find((v) => v === params.get('view')) ?? 'upcoming';
  const openId = params.get('appointment');
  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const list = useAppointments();
  const range = list.data ? calendarRange(list.data.now) : null;
  const calendar = useCalendar(range);
  const events = calendar.isError ? null : (calendar.data ?? null);
  const entries = list.data ? mergeEntries(list.data.appointments, list.data.patients, events) : [];
  const now = list.data?.now ?? null;
  const { upcoming, past } = now ? splitEntries(entries, now) : { upcoming: [], past: [] };
  const shown = view === 'upcoming' ? upcoming : past;
  const open = entries.find((e) => e.id === openId) ?? null;

  useLiveAppointments(
    async (id, change) => {
      const data = await fetchAppointments();
      const entry = mergeEntries(data.appointments, data.patients, null).find((e) => e.id === id);
      if (!entry) return null;
      const say =
        change === 'inserted'
          ? copy.live.inserted
          : entry.status === 'cancelled'
            ? copy.live.cancelled
            : copy.live.updated;
      return say(entry.name, entryWhen(entry));
    },
    (id) => setParams({ view: null, appointment: id }),
  );

  const syncError = calendar.isError && (
    <span className="flex items-center gap-sm">
      <span title={copy.syncErrorDetail}>
        <StatusChip tone="danger" icon={TriangleAlert} label={copy.syncError} />
      </span>
      <Button variant="text" size="sm" icon={RefreshCw} onClick={() => void calendar.refetch()}>
        {copy.retry}
      </Button>
    </span>
  );

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title={copy.title} actions={syncError || undefined} />
      {calendar.isError && (
        <p className="sr-only" role="status">
          {copy.syncErrorDetail}
        </p>
      )}
      <Tabs
        label={copy.viewsLabel}
        variant="segmented"
        value={view}
        onChange={(v) => setParams({ view: v === 'upcoming' ? null : v, appointment: null })}
        items={VIEWS.map((v) => ({ id: v, label: copy.views[v] }))}
      />
      {list.isError ? (
        <div className="rounded-lg border border-border bg-surface">
          <StateView
            kind="error"
            layout="page"
            title={copy.error.title}
            message={copy.error.message}
            action={{
              label: copy.error.retry,
              icon: RotateCcw,
              onClick: () => void list.refetch(),
            }}
          />
        </div>
      ) : !list.isPending && shown.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface">
          <StateView
            kind="empty"
            size="lg"
            icon={CalendarDays}
            title={copy.empty[view].title}
            message={copy.empty[view].message}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <DataTable
            caption={copy.title}
            columns={columns}
            groups={dayGroups(shown, now ?? new Date(0))}
            loading={list.isPending}
            getRowKey={(e) => e.id}
            onRowClick={(e) => setParams({ appointment: e.id })}
            rowLabel={(e) => copy.rowLabel(e.name)}
          />
          {!list.isPending && (
            <p className="border-t border-border px-lg py-md text-body-sm text-secondary">
              {copy.showing(shown.length, view)}
            </p>
          )}
        </div>
      )}
      <AppointmentPanel entry={open} onClose={() => setParams({ appointment: null })} />
    </div>
  );
}
