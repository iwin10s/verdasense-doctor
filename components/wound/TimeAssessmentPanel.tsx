/**
 * TimeAssessmentPanel (Notes tab; no Stitch screen, plan §3 decision 45,
 * architecture §11): the selected check's patient-confirmed T.I.M.E.
 * assessment in a collapsible section. The heading is a disclosure button
 * (aria-expanded / aria-controls); the parent owns `open`, so live data never
 * collapses it. Tissue reuses TissueCompositionBar (no text in segments) and
 * TissueLegend (colour + name + %). Infection, moisture and edge are
 * label: value rows; a corrected value says "(corrected)". States: loading,
 * error (with Retry), empty, ready. Values arrive formatted.
 */
import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

import { Skeleton } from '@/components/ui/Skeleton';
import { StateView } from '@/components/ui/StateView';
import { TissueCompositionBar, type TissueShares } from '@/components/wound/TissueCompositionBar';
import { TissueLegend } from '@/components/wound/TissueLegend';
import { cn } from '@/lib/cn';

export const TIME_ASSESSMENT_TITLE = 'T.I.M.E. assessment';
export const NO_TIME_ASSESSMENT = 'No T.I.M.E. assessment for this check.';
export const TIME_ASSESSMENT_ERROR = "The T.I.M.E. assessment couldn't be loaded.";
export const CORRECTED = '(corrected)';

export interface TimeAssessmentView {
  tissue: TissueShares;
  infection: string;
  moisture: string;
  edge: string;
  /** "Assessed 14 Oct 2026". */
  assessedLine: string;
  /** "Patient-confirmed" or "Patient-confirmed · 2 values corrected". */
  confirmation: string;
  corrected: { tissue: boolean; infection: boolean; moisture: boolean; edge: boolean };
}

export interface TimeAssessmentPanelProps {
  open: boolean;
  onToggle: () => void;
  state: 'loading' | 'error' | 'empty' | 'ready';
  assessment?: TimeAssessmentView | null;
  /** Error state: a "Try again" action. */
  onRetry?: () => void;
  className?: string;
}

function Corrected({ show }: { show: boolean }) {
  return show ? <span className="text-label-sm text-secondary"> {CORRECTED}</span> : null;
}

export function TimeAssessmentPanel({
  open,
  onToggle,
  state,
  assessment,
  onRetry,
  className,
}: TimeAssessmentPanelProps) {
  const bodyId = useId();
  const ready = state === 'ready' && assessment;
  return (
    <section
      aria-label={TIME_ASSESSMENT_TITLE}
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-border bg-surface',
        className,
      )}
    >
      <h3 className="text-label-md text-heading">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
          className={cn(
            'flex w-full items-center justify-between gap-sm px-md py-sm text-left',
            'hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
          )}
        >
          {TIME_ASSESSMENT_TITLE}
          <ChevronDown
            aria-hidden
            className={cn('size-icon-sm shrink-0 text-secondary', open && 'rotate-180')}
          />
        </button>
      </h3>
      <div id={bodyId} hidden={!open} className="border-t border-border">
        {open &&
          (state === 'loading' ? (
            <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-sm p-md">
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </div>
          ) : state === 'error' ? (
            <StateView
              kind="error"
              title={TIME_ASSESSMENT_ERROR}
              action={onRetry ? { label: 'Try again', onClick: onRetry } : undefined}
            />
          ) : !ready ? (
            <p className="p-md text-body-sm text-secondary">{NO_TIME_ASSESSMENT}</p>
          ) : (
            <div className="flex flex-col gap-md p-md">
              <div className="flex flex-col gap-sm">
                <p className="text-label-sm text-secondary uppercase">
                  Tissue
                  <Corrected show={assessment.corrected.tissue} />
                </p>
                <TissueCompositionBar tissue={assessment.tissue} />
                <TissueLegend tissue={assessment.tissue} />
              </div>
              <dl className="flex flex-col divide-y divide-divider">
                {(
                  [
                    ['Infection', assessment.infection, assessment.corrected.infection],
                    ['Moisture', assessment.moisture, assessment.corrected.moisture],
                    ['Edge', assessment.edge, assessment.corrected.edge],
                  ] as const
                ).map(([label, value, corrected]) => (
                  <div
                    key={label}
                    className="flex flex-wrap items-baseline justify-between gap-x-md gap-y-xs py-sm"
                  >
                    <dt className="text-body-sm text-secondary">{label}</dt>
                    <dd className="min-w-none text-body-sm text-body wrap-anywhere">
                      {value}
                      <Corrected show={corrected} />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-body-sm text-secondary wrap-anywhere">
                {assessment.assessedLine} · {assessment.confirmation}
              </p>
            </div>
          ))}
      </div>
    </section>
  );
}
