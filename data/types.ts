/**
 * Domain types the repositories return (architecture §2.3). Never raw rows:
 * rows are parsed with Zod in the domain files (patients.ts, checks.ts …).
 */
import type { MeasureCheck } from '@/lib/measurement';

export interface Patient {
  id: string;
  /** Missing names hide their line (architecture §2.6). */
  name: string | null;
  email: string | null;
  phone: string | null;
  dateOfBirth: Date | null;
  clinicLocation: string | null;
  photoUrl: string | null;
  joinedAt: Date | null;
}

export interface TissueShares {
  granulation: number;
  slough: number;
  necrotic: number;
}

/** One wound check (a `wounds` row). Area comes from lib/measurement, never a stored cm². */
export interface Check extends MeasureCheck {
  patientId: string;
  imageUrl: string;
  /** Percent shares from tissue_composition; null without tissue data. */
  tissue: TissueShares | null;
}

export interface DoctorNote {
  id: string;
  checkId: string;
  patientId: string;
  doctorId: string;
  body: string;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: string | null;
}

export interface Doctor {
  id: string;
  /** "Dr. " is added by formatDoctorName; null hides the line. */
  displayName: string | null;
  specialty: string | null;
  photoUrl: string | null;
}

/** A live change, from Supabase Realtime or the sample "Fire live event". */
export type LiveEvent =
  | { kind: 'check-added'; check: Check }
  /** An appointment row was inserted or changed (realtime on `appointments`). */
  | {
      kind: 'appointment-changed';
      appointmentId: string;
      patientId: string;
      /** Realtime INSERT or UPDATE on the row. */
      change: 'inserted' | 'updated';
    }
  /** A doctor note was written or edited (realtime on `doctor_notes`). */
  | {
      kind: 'note-changed';
      noteId: string;
      checkId: string;
      patientId: string;
      /** Who wrote or last edited it (updated_by, else the author). */
      editorId: string;
    };

/** What happened, for copy in the feature (architecture §6). */
export type DataErrorKind =
  | 'NotSignedIn'
  | 'NotAllowed'
  | 'NotFound'
  | 'Network'
  | 'Unexpected'
  /** Sign-in: wrong password or unknown email (never says which, FR_DAU_03). */
  | 'InvalidCredentials';

export class DataError extends Error {
  constructor(
    readonly kind: DataErrorKind,
    message: string = kind,
  ) {
    super(message);
    this.name = 'DataError';
  }
}
