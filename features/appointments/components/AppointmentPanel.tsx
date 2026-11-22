'use client';

/**
 * Appointment detail side panel (Stitch "Appointments" drawer; §10/§11: no
 * "Clinical Context & Notes", no "Synced" card, no Reschedule/Cancel).
 */
import { CalendarDays, ExternalLink } from 'lucide-react';
import Link from 'next/link';

import { Avatar, InfoBanner, ListRow, ListRows, SidePanel } from '@/components';
import {
  AppointmentStatus,
  AppointmentType,
} from '@/features/appointments/components/AppointmentCells';
import { MeetLinkCard } from '@/features/appointments/components/MeetLinkCard';
import { appointmentsCopy } from '@/features/appointments/copy';
import { type AppointmentEntry, entryWhen } from '@/features/appointments/model';

const copy = appointmentsCopy.panel;

export function AppointmentPanel({
  entry,
  onClose,
}: {
  entry: AppointmentEntry | null;
  onClose: () => void;
}) {
  return (
    <SidePanel open={entry !== null} title={copy.title} onClose={onClose}>
      {entry && (
        <div className="flex flex-col gap-lg">
          <div className="flex items-center justify-between gap-sm rounded-lg border border-border bg-surface-subtle p-md">
            <div className="flex items-center gap-smd">
              <Avatar
                size="md"
                label={entry.name}
                initials={entry.initials}
                photoUrl={entry.photoUrl}
                icon={entry.kind === 'calendar' ? CalendarDays : undefined}
              />
              <div className="flex flex-col">
                <span className="text-label-md text-heading">{entry.name}</span>
                {entry.phone && <span className="text-body-sm text-secondary">{entry.phone}</span>}
              </div>
            </div>
            {entry.patientId && (
              <Link
                href={`/patients/${entry.patientId}`}
                className="inline-flex items-center gap-xs text-label-md text-primary hover:underline"
              >
                <ExternalLink aria-hidden className="size-icon-sm" />
                {copy.profile}
              </Link>
            )}
          </div>
          <section aria-label={copy.schedule} className="flex flex-col gap-sm">
            <h3 className="text-label-sm text-secondary uppercase">{copy.schedule}</h3>
            <ListRows>
              <ListRow label={copy.when} value={entryWhen(entry)} />
              <ListRow label={copy.type} value={<AppointmentType entry={entry} />} />
              <ListRow label={copy.status} value={<AppointmentStatus entry={entry} />} />
            </ListRows>
          </section>
          {entry.meetLink && <MeetLinkCard link={entry.meetLink} />}
          {entry.notInCalendar && <InfoBanner tone="warning">{copy.notInCalendar}</InfoBanner>}
          {entry.kind === 'calendar' && <InfoBanner tone="info">{copy.calendarOnly}</InfoBanner>}
        </div>
      )}
    </SidePanel>
  );
}
