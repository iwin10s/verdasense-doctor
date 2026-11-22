/**
 * Status and type cells (§10: "Confirmed" / "Cancelled", never "Booked" or
 * "Completed"). Chips and labels may wrap so the table fits at 1024px.
 */
import {
  CalendarCheck,
  CalendarDays,
  CalendarX,
  CheckCircle2,
  CircleHelp,
  User,
  Video,
  XCircle,
} from 'lucide-react';

import { StatusChip } from '@/components';
import { appointmentsCopy as copy } from '@/features/appointments/copy';
import type { AppointmentEntry } from '@/features/appointments/model';

const wrap = 'whitespace-normal';

export function AppointmentStatus({ entry }: { entry: AppointmentEntry }) {
  return (
    <div className="flex flex-wrap items-center gap-xs">
      {entry.status === 'confirmed' && (
        <StatusChip
          tone="success"
          icon={CheckCircle2}
          label={copy.status.confirmed}
          className={wrap}
        />
      )}
      {entry.status === 'cancelled' && (
        <StatusChip tone="danger" icon={XCircle} label={copy.status.cancelled} className={wrap} />
      )}
      {entry.status === 'unknown' && (
        <StatusChip tone="neutral" icon={CircleHelp} label={copy.status.unknown} className={wrap} />
      )}
      {entry.status === 'calendar' && (
        <StatusChip
          tone="primary"
          icon={CalendarCheck}
          label={copy.status.calendar}
          className={wrap}
        />
      )}
      {entry.notInCalendar && (
        <StatusChip
          tone="warning"
          icon={CalendarX}
          label={copy.status.notInCalendar}
          className={wrap}
        />
      )}
    </div>
  );
}

export function AppointmentType({ entry }: { entry: AppointmentEntry }) {
  const Icon = entry.type === 'video' ? Video : entry.type === 'in_clinic' ? User : CalendarDays;
  const label = entry.type ? copy.types[entry.type] : copy.types.calendar;
  return (
    <span className="inline-flex items-center gap-xs text-body-sm text-secondary">
      <Icon aria-hidden className="size-icon-sm shrink-0" />
      {label}
    </span>
  );
}
