'use client';

/**
 * Progress tab (FR_HEA_01–05; Stitch "Patient Detail - Progress Tab" and
 * "… (Head Wound)"): summary strip, wound area chart, tissue history and the
 * tissue map timeline, all for the selected wound site. Live checks update
 * everything in place (the screen's useLiveChecks refetches the bundle).
 */
import { WoundSizeChart } from '@/components';
import type { Check } from '@/data/types';
import { ProgressSummary } from '@/features/patient-detail/components/ProgressSummary';
import { TissueHistoryList } from '@/features/patient-detail/components/TissueHistoryList';
import { TissueMapTimeline } from '@/features/patient-detail/components/TissueMapTimeline';
import { detailCopy } from '@/features/patient-detail/copy';
import { useCheckImageState } from '@/features/patient-detail/hooks/usePatientDetail';
import {
  progressSummary,
  serialChecks,
  tissueHistory,
  tissueTimeline,
} from '@/features/patient-detail/model';
import { chartPointsFor, type WoundSiteSummary } from '@/lib/measurement';

export interface ProgressTabProps {
  patientId: string;
  site: WoundSiteSummary;
  now: Date;
}

export function ProgressTab({ patientId, site, now }: ProgressTabProps) {
  const { imagesOf, loadingFor } = useCheckImageState(patientId, site.checks as Check[]);
  const summary = progressSummary(site, now);
  const history = tissueHistory(site);
  const timeline = tissueTimeline(site);
  const points = chartPointsFor(site);
  const calibrated = site.latestArea.calibrated;
  return (
    <div className="flex flex-col gap-lg">
      <ProgressSummary summary={summary} />
      <div className="grid grid-cols-1 gap-lg lg:grid-cols-2">
        <section
          aria-labelledby="area-chart-title"
          className="flex min-w-none flex-col gap-md rounded-lg border border-border bg-surface p-page"
        >
          <h2 id="area-chart-title" className="text-title-md text-heading">
            {detailCopy.progress.chartTitle(calibrated)}
          </h2>
          <WoundSizeChart points={points} calibrated={calibrated} />
        </section>
        <TissueHistoryList history={history} checks={serialChecks(site.checks.length)} />
      </div>
      <TissueMapTimeline
        items={timeline}
        checks={serialChecks(site.checks.length)}
        mapOf={(id) => imagesOf(id)?.tissueMap ?? null}
        loadingFor={loadingFor}
      />
    </div>
  );
}
