/**
 * ReviewChip: whether a check has a doctor's note. "Awaiting review" (neutral,
 * clock) or "Note added" (success, check), with " · Dr. <name>" when a name is
 * given (already formatted: formatDoctorName). `compact` is the roster's short
 * form: "Added", or plain "None" text.
 */
import { Check, Clock } from 'lucide-react';

import { StatusChip } from '@/components/ui/StatusChip';

export interface ReviewChipProps {
  status: 'awaitingReview' | 'noteAdded';
  doctorName?: string | null;
  compact?: boolean;
  className?: string;
}

export function ReviewChip({ status, doctorName, compact = false, className }: ReviewChipProps) {
  if (compact) {
    return status === 'noteAdded' ? (
      <StatusChip tone="success" icon={Check} label="Added" className={className} />
    ) : (
      <span className="text-body-sm text-secondary">None</span>
    );
  }
  if (status === 'awaitingReview') {
    return <StatusChip tone="neutral" icon={Clock} label="Awaiting review" className={className} />;
  }
  const label = doctorName ? `Note added · ${doctorName}` : 'Note added';
  return <StatusChip tone="success" icon={Check} label={label} className={className} />;
}
