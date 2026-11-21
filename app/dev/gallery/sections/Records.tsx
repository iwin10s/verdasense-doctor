'use client';

import { useState } from 'react';

import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import {
  AreaDeltaChip,
  Breadcrumbs,
  Button,
  CheckListRow,
  ChipGroup,
  type ImageView,
  ImageViewer,
  ListRow,
  ListRows,
  SidePanel,
  Tabs,
  TissueCompositionBar,
  TissueLegend,
  WoundImageFrame,
  WoundThumbnail,
} from '@/components';
import { formatDate, formatDayMonth, formatTime } from '@/lib/format';

// Neutral placeholders (flat shapes, not real wounds). Sample data lives only in app/dev.
const svg = (body: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">${body}</svg>`);
const PHOTO = svg(
  '<rect width="160" height="100" fill="#E2E8F0"/><ellipse cx="80" cy="50" rx="34" ry="22" fill="#F87171"/>',
);
const OUTLINE = svg(
  '<rect width="160" height="100" fill="#E2E8F0"/><ellipse cx="80" cy="50" rx="34" ry="22" fill="#F87171"/><ellipse cx="80" cy="50" rx="36" ry="24" fill="none" stroke="#2563EB" stroke-width="2" stroke-dasharray="5 3"/>',
);
const TISSUE = svg(
  '<rect width="160" height="100" fill="#E2E8F0"/><ellipse cx="80" cy="50" rx="34" ry="22" fill="#DC2626"/><ellipse cx="92" cy="46" rx="12" ry="8" fill="#FACC15"/><circle cx="66" cy="56" r="5" fill="#1E293B"/>',
);

const CHECK = new Date(Date.UTC(2026, 9, 14, 2, 12));
const EARLIER = new Date(Date.UTC(2026, 9, 7, 1, 45));
const DATE = formatDate(CHECK);
const TIME = formatTime(CHECK);
const SINCE = formatDayMonth(EARLIER);
const TISSUE_SHARES = { granulation: 0.65, slough: 0.25, necrotic: 0.1 };

export function RecordsSection() {
  const [tab, setTab] = useState('checks');
  const [range, setRange] = useState('upcoming');
  const [site, setSite] = useState('leg');
  const [panel, setPanel] = useState(false);
  const [view, setView] = useState<ImageView>('outline');
  const [zoom, setZoom] = useState(false);
  const [selected, setSelected] = useState(0);
  return (
    <GalleryGroup title="Records">
      <GalleryBlock name="Breadcrumbs">
        <Breadcrumbs
          items={[{ label: 'Patients', href: '#patients' }, { label: 'Aisyah Rahman' }]}
        />
      </GalleryBlock>
      <GalleryBlock name="Tabs">
        <div className="w-full">
          <Tabs
            label="Patient sections"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'checks', label: 'Checks' },
              { id: 'progress', label: 'Progress' },
              { id: 'notes', label: 'Notes' },
            ]}
          />
        </div>
        <Tabs
          label="Appointments range"
          variant="segmented"
          value={range}
          onChange={setRange}
          items={[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past' },
          ]}
        />
      </GalleryBlock>
      <GalleryBlock name="ChipGroup">
        <ChipGroup
          label="Wound"
          value={site}
          onChange={setSite}
          options={[
            { id: 'leg', label: 'Left leg (5 checks)' },
            { id: 'head', label: 'Head (2)' },
            { id: 'unnamed', label: 'Unnamed wound (1)' },
          ]}
        />
      </GalleryBlock>
      <GalleryBlock name="ListRow">
        <div className="w-dialog">
          <ListRows>
            <ListRow label="Date of birth" value={formatDate(new Date(Date.UTC(1990, 4, 15)))} />
            <ListRow label="Clinic" value="Demo Clinic" />
            <ListRow label="Phone (hidden: missing)" value={null} />
          </ListRows>
        </div>
      </GalleryBlock>
      <GalleryBlock name="SidePanel">
        <Button size="sm" variant="secondary" onClick={() => setPanel(true)}>
          Open patient profile
        </Button>
        <SidePanel open={panel} title="Patient profile" onClose={() => setPanel(false)}>
          <ListRows>
            <ListRow label="Name" value="Aisyah Rahman" />
            <ListRow label="Clinic" value="Demo Clinic" />
          </ListRows>
        </SidePanel>
      </GalleryBlock>
      <GalleryBlock name="WoundThumbnail">
        <WoundThumbnail src={PHOTO} alt={`Check photo, ${DATE}`} />
        <WoundThumbnail src={PHOTO} alt={`Check photo, ${DATE}`} size="sm" />
        <WoundThumbnail src={null} alt={`Check photo, ${DATE}`} />
        <WoundThumbnail src={PHOTO} alt="Loading" loading />
      </GalleryBlock>
      <GalleryBlock name="AreaDeltaChip">
        <AreaDeltaChip delta={-2.1} calibrated since={SINCE} />
        <AreaDeltaChip delta={1.3} calibrated approximate since={SINCE} />
        <AreaDeltaChip delta={0} calibrated since={SINCE} />
        <AreaDeltaChip delta={-300} calibrated={false} approximate />
      </GalleryBlock>
      <GalleryBlock name="TissueCompositionBar">
        <div className="flex w-dialog flex-col gap-md">
          <TissueCompositionBar tissue={TISSUE_SHARES} />
          <TissueCompositionBar tissue={TISSUE_SHARES} size="compact" />
          <TissueCompositionBar tissue={{ granulation: 1, slough: 0, necrotic: 0 }} />
          <TissueCompositionBar tissue={null} />
          <TissueCompositionBar tissue={{ granulation: 0, slough: 0, necrotic: 0 }} />
        </div>
      </GalleryBlock>
      <GalleryBlock name="TissueLegend">
        <TissueLegend tissue={TISSUE_SHARES} />
        <TissueLegend withPercentages={false} />
      </GalleryBlock>
      <GalleryBlock name="CheckListRow">
        <div className="flex w-list-col flex-col divide-y divide-divider rounded-lg border border-border bg-surface">
          {[0, 1].map((i) => (
            <CheckListRow
              key={i}
              date={i === 0 ? DATE : formatDate(EARLIER)}
              time={i === 0 ? TIME : formatTime(EARLIER)}
              area={i === 0 ? '18.4 cm²' : '20.5 cm²'}
              thumbnailSrc={PHOTO}
              review={
                i === 0
                  ? { status: 'noteAdded', doctorName: 'Dr. Aria' }
                  : { status: 'awaitingReview' }
              }
              tissueSummary={i === 0 ? 'Granulation 65%' : 'Granulation 58%'}
              delta={i === 0 ? <AreaDeltaChip delta={-2.1} calibrated since={SINCE} /> : undefined}
              selected={selected === i}
              onSelect={() => setSelected(i)}
            />
          ))}
          <CheckListRow
            date={DATE}
            area="—"
            thumbnailSrc={null}
            review={{ status: 'awaitingReview' }}
            compact
          />
        </div>
      </GalleryBlock>
      <GalleryBlock name="WoundImageFrame">
        <div className="w-dialog overflow-hidden rounded-lg border border-border">
          <WoundImageFrame
            images={{ photo: PHOTO, outline: OUTLINE, tissueMap: TISSUE }}
            view={view}
            onViewChange={setView}
            alt={`Check photo, ${DATE}`}
            onZoom={() => setZoom(true)}
          />
        </div>
        <div className="w-dialog overflow-hidden rounded-lg border border-border">
          <WoundImageFrame
            images={{ photo: PHOTO }}
            view="photo"
            onViewChange={() => {}}
            alt="Photo only (no AI outline)"
          />
        </div>
        <div className="w-dialog overflow-hidden rounded-lg border border-border">
          <WoundImageFrame images={{}} view="photo" onViewChange={() => {}} alt="Missing photo" />
        </div>
        <div className="w-dialog overflow-hidden rounded-lg border border-border">
          {/* Error: the URL fails to load (e.g. an expired signed URL). */}
          <WoundImageFrame
            images={{ photo: 'data:image/png;base64,broken' }}
            view="photo"
            onViewChange={() => {}}
            alt="Photo that fails to load"
            onZoom={() => {}}
          />
        </div>
        <div className="w-dialog overflow-hidden rounded-lg border border-border">
          <WoundImageFrame
            images={{ photo: PHOTO }}
            view="photo"
            onViewChange={() => {}}
            alt="Loading"
            loading
          />
        </div>
      </GalleryBlock>
      <GalleryBlock name="ImageViewer">
        <Button size="sm" variant="secondary" onClick={() => setZoom(true)}>
          Open image viewer
        </Button>
        <ImageViewer
          open={zoom}
          src={view === 'photo' ? PHOTO : view === 'outline' ? OUTLINE : TISSUE}
          alt={`Check photo, ${DATE}`}
          onClose={() => setZoom(false)}
        />
      </GalleryBlock>
    </GalleryGroup>
  );
}
