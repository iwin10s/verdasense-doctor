'use client';

/**
 * The selected check (Stitch "Patient Detail" right panel): image views with
 * zoom, the wound area with its change since the previous check, and the
 * tissue classification (or "unavailable").
 */
import { Info, Sparkles } from 'lucide-react';
import { useState } from 'react';

import {
  AreaDeltaChip,
  type ImageView,
  ImageViewer,
  MetricValue,
  StatusChip,
  TissueCompositionBar,
  TissueLegend,
  WoundImageFrame,
} from '@/components';
import type { CheckImages } from '@/data/storage';
import { detailCopy as copy } from '@/features/patient-detail/copy';
import type { CheckDetailView } from '@/features/patient-detail/model';

export interface CheckDetailPanelProps {
  detail: CheckDetailView;
  images: CheckImages | null;
  imagesLoading: boolean;
}

export function CheckDetailPanel({ detail, images, imagesLoading }: CheckDetailPanelProps) {
  const [view, setView] = useState<ImageView>('outline');
  const [zoom, setZoom] = useState(false);
  // Fall back to the photo when the chosen view has no image for this check.
  const shown: ImageView = images?.[view] ? view : 'photo';
  const alt = copy.checkPhoto(detail.dateText ?? '');
  const src = images?.[shown] ?? null;
  return (
    <section className="flex min-w-none flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface">
      <WoundImageFrame
        images={images ?? {}}
        view={shown}
        onViewChange={setView}
        alt={alt}
        loading={imagesLoading}
        onZoom={() => setZoom(true)}
      />
      {src && <ImageViewer open={zoom} src={src} alt={alt} onClose={() => setZoom(false)} />}
      <div className="flex flex-col gap-lg p-lg">
        <div className="flex flex-wrap items-start justify-between gap-sm border-b border-divider pb-md">
          <MetricValue
            label={copy.woundArea}
            value={detail.area.value}
            state={detail.area.state}
            method={detail.area.method}
          />
          {detail.delta && (
            <AreaDeltaChip
              delta={detail.delta.delta}
              calibrated={detail.delta.calibrated}
              approximate={detail.delta.approximate}
              since={detail.delta.since}
            />
          )}
        </div>
        <div className="flex flex-col gap-smd">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="text-label-md text-heading">{copy.tissueTitle}</h2>
            {detail.tissue && <StatusChip tone="primary" icon={Sparkles} label={copy.aiTag} />}
          </div>
          {detail.tissue ? (
            <>
              <TissueCompositionBar tissue={detail.tissue} />
              {/* Three equal columns as in Stitch "Patient Detail - Wing Teng" from 1280px;
                  narrower panels wrap (they overlap in three columns at 1024px). */}
              <TissueLegend
                tissue={detail.tissue}
                className="xl:grid xl:grid-cols-3 xl:gap-x-smd"
              />
            </>
          ) : (
            <p className="flex items-center gap-sm rounded-lg border border-border bg-surface-subtle p-smd text-body-sm text-body">
              <Info aria-hidden className="size-icon-sm shrink-0 text-secondary" />
              {copy.noTissue}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
