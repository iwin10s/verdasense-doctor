'use client';

/**
 * Checks tab (FR_WMO_01–04): the site's checks, newest first, and the
 * selected check. Selection comes from the URL (`check`), else the newest
 * check when the tab first loaded, so a live check never moves it.
 */
import { CheckListRow } from '@/components';
import type { Check, Doctor, DoctorNote } from '@/data/types';
import { CheckDetailPanel } from '@/features/patient-detail/components/CheckDetailPanel';
import { detailCopy as copy } from '@/features/patient-detail/copy';
import { useCheckImages } from '@/features/patient-detail/hooks/usePatientDetail';
import { checkDetail, checkRows } from '@/features/patient-detail/model';
import type { WoundSiteSummary } from '@/lib/measurement';

export interface ChecksTabProps {
  patientId: string;
  site: WoundSiteSummary;
  notes: readonly DoctorNote[];
  doctors: readonly Doctor[];
  selectedId: string;
  onSelect: (checkId: string) => void;
}

export function ChecksTab({
  patientId,
  site,
  notes,
  doctors,
  selectedId,
  onSelect,
}: ChecksTabProps) {
  const rows = checkRows(site, notes, doctors);
  const images = useCheckImages(patientId, site.checks as Check[]);
  const detail = checkDetail(site, selectedId) ?? checkDetail(site, rows[0]!.id)!;
  // A check whose images aren't in hand yet is loading, not missing: the
  // previous site's images stay as placeholder data while this site's load.
  const imagesOf = (id: string) => images.data?.[id] ?? null;
  const loadingFor = (id: string) =>
    !imagesOf(id) && (images.isPending || images.isPlaceholderData || images.isFetching);
  return (
    <div className="flex flex-col items-start gap-md lg:flex-row">
      <section
        aria-label={copy.checksTitle}
        className="flex w-full shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-surface lg:w-list-col"
      >
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-md py-sm">
          <span className="text-label-sm text-secondary uppercase">{copy.checksTitle}</span>
          <span className="text-label-sm text-secondary">{copy.newestFirst}</span>
        </div>
        <ul className="flex flex-col divide-y divide-divider">
          {rows.map((r) => (
            <li key={r.id}>
              <CheckListRow
                date={r.date}
                time={r.time}
                area={r.area}
                thumbnailSrc={imagesOf(r.id)?.photo ?? null}
                thumbnailLoading={loadingFor(r.id)}
                review={r.review}
                tissueSummary={r.tissueSummary}
                selected={r.id === detail.id}
                onSelect={() => onSelect(r.id)}
              />
            </li>
          ))}
        </ul>
      </section>
      <CheckDetailPanel
        key={detail.id}
        detail={detail}
        images={imagesOf(detail.id)}
        imagesLoading={loadingFor(detail.id)}
      />
    </div>
  );
}
