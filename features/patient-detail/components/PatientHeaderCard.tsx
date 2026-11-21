'use client';

/**
 * The patient strip on every detail screen (Stitch "Patient Detail"): avatar,
 * name, "date of birth · phone" (missing parts hide), and "Patient profile",
 * which opens the profile side panel (FR_PAT_03).
 */
import { UserRound } from 'lucide-react';
import { useState } from 'react';

import { Avatar, Button, ListRow, ListRows, SidePanel } from '@/components';
import type { Clinic } from '@/data/clinic';
import type { Patient } from '@/data/types';
import { detailCopy as copy } from '@/features/patient-detail/copy';
import { formatDate, initialsOf } from '@/lib/format';

export interface PatientHeaderCardProps {
  patient: Patient;
  clinic: Clinic | null;
  /** "2 (Left leg, Unnamed wound)"; null hides the line. */
  woundsSummary: string | null;
}

export function PatientHeaderCard({ patient, clinic, woundsSummary }: PatientHeaderCardProps) {
  const [open, setOpen] = useState(false);
  const name = patient.name ?? copy.unnamedPatient;
  const meta = [patient.dateOfBirth ? formatDate(patient.dateOfBirth) : null, patient.phone]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="flex items-center justify-between gap-md rounded-lg border border-border bg-surface p-md">
      <div className="flex items-center gap-md">
        <Avatar
          size="lg"
          label={name}
          initials={initialsOf(patient.name)}
          photoUrl={patient.photoUrl}
        />
        <div className="flex flex-col">
          <h1 className="text-headline-md text-heading">{name}</h1>
          {meta && <p className="text-body-sm text-secondary">{meta}</p>}
        </div>
      </div>
      <Button variant="secondary" size="sm" icon={UserRound} onClick={() => setOpen(true)}>
        {copy.profileButton}
      </Button>
      <SidePanel open={open} title={copy.profile.title} onClose={() => setOpen(false)}>
        <ListRows>
          <ListRow label={copy.profile.fullName} value={patient.name} />
          <ListRow label={copy.profile.email} value={patient.email} />
          <ListRow label={copy.profile.phone} value={patient.phone} />
          <ListRow
            label={copy.profile.dateOfBirth}
            value={patient.dateOfBirth ? formatDate(patient.dateOfBirth) : null}
          />
          <ListRow label={copy.profile.clinicName} value={clinic?.name} />
          <ListRow
            label={copy.profile.clinicAddress}
            value={clinic?.address ?? patient.clinicLocation}
          />
          <ListRow label={copy.profile.wounds} value={woundsSummary} />
          <ListRow
            label={copy.profile.joined}
            value={patient.joinedAt ? formatDate(patient.joinedAt) : null}
          />
        </ListRows>
      </SidePanel>
    </div>
  );
}
