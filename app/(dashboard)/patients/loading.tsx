import { PageHeader, Skeleton } from '@/components';
import { patientsCopy } from '@/features/patients/copy';

/** Route-level loading (architecture §6), the same skeleton as the screen's. */
export default function PatientsLoading() {
  return (
    <>
      <PageHeader
        title={patientsCopy.title}
        count={<Skeleton shape="text" className="block w-thumb-md" />}
      />
      <div className="flex flex-col gap-sm rounded-lg border border-border bg-surface p-md">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} shape="row" />
        ))}
      </div>
    </>
  );
}
