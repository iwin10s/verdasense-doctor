/**
 * AiRecommendationCard (Stitch Notes tab, "Latest AI recommendation"): the AI
 * dressing suggestion for the latest check, shown next to the note composer.
 * Ready: the check summary (thumbnail, area, main tissue with its colour and
 * label), recommended dressing types, the clinical reason, cautions and
 * sources, and the "review before advising" strip. Also (FR_REC_01): none (no
 * recommendation yet), blocked (the safety check withheld it), failed (the
 * service couldn't be reached; optional Try again) and loading. The disclaimer
 * shows in every state that shows a recommendation (FR_REC_02), i.e. ready. Always marked AI-generated, never
 * presented as the doctor's advice. Values arrive formatted.
 */
import { AlertCircle, Info, type LucideIcon, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusChip } from '@/components/ui/StatusChip';
import { WoundThumbnail } from '@/components/wound/WoundThumbnail';
import { cn } from '@/lib/cn';

export const AI_DISCLAIMER = 'AI-generated. Review before advising the patient.';
export const NO_RECOMMENDATION = 'No recommendation yet for the latest check.';
/** The app's titles (recommendation_screen.dart), with a calm one-line reason. */
export const BLOCKED_TITLE = 'Suggestion withheld';
export const BLOCKED_MESSAGE = 'The safety check held back a dressing suggestion for this check.';
export const FAILED_TITLE = 'The recommendation service is unavailable';
export const FAILED_MESSAGE = "The recommendation couldn't be loaded.";

type Tissue = 'granulation' | 'slough' | 'necrotic';
const TISSUE_DOT: Record<Tissue, string> = {
  granulation: 'bg-tissue-granulation',
  slough: 'border border-tissue-slough-edge bg-tissue-slough',
  necrotic: 'bg-tissue-necrotic',
};

export interface RecommendationSource {
  ref: string;
  title: string;
  section?: string | null;
}

export interface AiRecommendationCardProps {
  state: 'ready' | 'none' | 'blocked' | 'failed' | 'loading';
  /** Failed state only: shows a "Try again" button. */
  onRetry?: () => void;
  /** The check's date: "Check: 14 Oct 2026". */
  checkDate?: string | null;
  summary?: {
    thumbnailSrc: string | null;
    area: string;
    /** Main tissue, e.g. { kind: 'granulation', label: '65% granulation' }. */
    tissue?: { kind: Tissue; label: string } | null;
  } | null;
  categories?: readonly string[];
  reason?: string | null;
  cautions?: readonly string[];
  sources?: readonly RecommendationSource[];
  className?: string;
}

function Message({
  icon: Icon,
  title,
  message,
  action,
}: {
  icon: LucideIcon;
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-sm p-xl text-center">
      <span
        aria-hidden
        className="flex size-avatar-lg items-center justify-center rounded-full bg-surface-subtle text-secondary"
      >
        <Icon className="size-icon-md" />
      </span>
      {title && <h3 className="text-label-md text-heading">{title}</h3>}
      <p className="text-body-sm text-secondary">{message}</p>
      {action}
    </div>
  );
}

function Label({ children }: { children: string }) {
  return <h3 className="text-label-sm text-secondary uppercase">{children}</h3>;
}

export function AiRecommendationCard({
  state,
  checkDate,
  summary,
  categories = [],
  reason,
  cautions = [],
  sources = [],
  onRetry,
  className,
}: AiRecommendationCardProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      aria-busy={state === 'loading' || undefined}
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-border bg-surface',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-sm border-b border-border p-md">
        <div className="flex flex-col">
          <h2 id={titleId} className="text-title-md text-heading">
            Latest AI recommendation
          </h2>
          {checkDate && <span className="text-label-sm text-secondary">Check: {checkDate}</span>}
        </div>
        <StatusChip tone="primary" icon={Sparkles} label="AI-generated" />
      </div>

      {state === 'loading' && (
        <div className="flex flex-col gap-md p-md">
          <Skeleton shape="row" />
          <Skeleton shape="text" />
          <Skeleton shape="text" />
        </div>
      )}

      {state === 'none' && <Message icon={Info} message={NO_RECOMMENDATION} />}
      {state === 'blocked' && (
        <Message icon={ShieldAlert} title={BLOCKED_TITLE} message={BLOCKED_MESSAGE} />
      )}
      {state === 'failed' && (
        <Message
          icon={AlertCircle}
          title={FAILED_TITLE}
          message={FAILED_MESSAGE}
          action={
            onRetry ? (
              <Button size="sm" variant="secondary" icon={RefreshCw} onClick={onRetry}>
                Try again
              </Button>
            ) : undefined
          }
        />
      )}

      {state === 'ready' && (
        <>
          <div className="flex flex-col gap-md p-md">
            {summary && (
              <div className="flex items-center gap-sm rounded-lg border border-border bg-surface-subtle p-sm">
                <WoundThumbnail
                  size="sm"
                  src={summary.thumbnailSrc}
                  alt={checkDate ? `Check photo, ${checkDate}` : 'Check photo'}
                />
                <div className="flex min-w-none flex-col">
                  <span className="text-title-md text-primary">{summary.area}</span>
                  {summary.tissue && (
                    <span className="flex items-center gap-xs text-body-sm text-secondary">
                      <span
                        aria-hidden
                        className={cn(
                          'size-sm shrink-0 rounded-full',
                          TISSUE_DOT[summary.tissue.kind],
                        )}
                      />
                      {summary.tissue.label}
                    </span>
                  )}
                </div>
              </div>
            )}
            {categories.length > 0 && (
              <div className="flex flex-col gap-xs">
                <Label>Recommended dressing</Label>
                <ul className="flex flex-wrap gap-sm">
                  {categories.map((c) => (
                    <li
                      key={c}
                      className="rounded-md bg-surface-selected px-smd py-xs text-label-md text-heading"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {reason && (
              <div className="flex flex-col gap-xs">
                <Label>Clinical reason</Label>
                <p className="text-body-md text-body">{reason}</p>
              </div>
            )}
            {cautions.length > 0 && (
              <div className="flex flex-col gap-xs">
                <Label>Cautions</Label>
                <ul className="flex list-disc flex-col gap-xs pl-lg text-body-sm text-body">
                  {cautions.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {sources.length > 0 && (
              <div className="flex flex-col gap-xs">
                <Label>{`Sources (${sources.length})`}</Label>
                <ol className="flex flex-col gap-xs text-body-sm text-secondary">
                  {sources.map((s) => (
                    <li key={s.ref}>
                      [{s.ref}] {s.title}
                      {s.section ? ` · ${s.section}` : ''}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
          <p className="mt-auto flex items-start gap-sm border-t border-border bg-surface-subtle px-md py-sm text-body-sm text-body">
            <Info aria-hidden className="mt-2xs size-icon-sm shrink-0 text-primary" />
            {AI_DISCLAIMER}
          </p>
        </>
      )}
    </section>
  );
}
