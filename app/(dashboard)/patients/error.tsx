'use client';

import { RotateCcw } from 'lucide-react';

import { PageHeader, StateView } from '@/components';
import { patientsCopy } from '@/features/patients/copy';

/** Route-level error (architecture §6): same copy as the screen's error state; never raw error text. */
export default function PatientsError({ reset }: { reset: () => void }) {
  return (
    <>
      <PageHeader title={patientsCopy.title} />
      <div className="rounded-lg border border-border bg-surface">
        <StateView
          kind="error"
          layout="page"
          title={patientsCopy.error.title}
          message={patientsCopy.error.message}
          action={{ label: patientsCopy.error.retry, icon: RotateCcw, onClick: reset }}
        />
      </div>
    </>
  );
}
