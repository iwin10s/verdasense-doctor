'use client';

import type { ReactNode } from 'react';

import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import { AreaDeltaChip, AreaTrendBadge, StatStrip, StatTile, WoundSizeChart } from '@/components';
import {
  changeSinceLabel,
  formatArea,
  formatChangeSince,
  formatDate,
  formatDayMonth,
} from '@/lib/format';

// Neutral demo values; the period and "since" text come from lib/format.
const NOW = new Date(Date.UTC(2026, 9, 20, 1));
const BASELINE = new Date(Date.UTC(2026, 8, 16, 1));
const FIRST = formatArea(25.2, { calibrated: true });
const LATEST = formatArea(16.8, { calibrated: true });

// Chart demo points (noon MYT); neutral values like the Stitch Progress tab.
const at = (month: number, day: number) => new Date(Date.UTC(2026, month - 1, day, 4));
const pt = (month: number, day: number, value: number, approximate = false) => ({
  date: at(month, day),
  value,
  approximate,
});
const STEADY = [
  pt(9, 16, 25.2),
  pt(9, 23, 23.8),
  pt(9, 30, 22.1),
  pt(10, 7, 20.5),
  pt(10, 14, 18.4),
  pt(10, 20, 16.8),
];
const MIXED = [
  pt(9, 2, 40, true),
  pt(9, 9, 38, true),
  pt(9, 23, 30),
  pt(9, 30, 28.5),
  pt(10, 7, 27),
  pt(10, 14, 25.5),
];
const MANY = Array.from({ length: 12 }, (_, k) => ({
  date: new Date(Date.UTC(2026, 7, 3, 4) + k * 7 * 24 * 60 * 60 * 1000),
  value: 30 - k * 1.2,
  approximate: false,
}));
const CHART_STATES: { label: string; node: ReactNode }[] = [
  { label: 'Outline checks (6)', node: <WoundSizeChart points={STEADY} calibrated /> },
  { label: 'Box then outline (method change)', node: <WoundSizeChart points={MIXED} calibrated /> },
  { label: 'One check', node: <WoundSizeChart points={[pt(10, 20, 4.2)]} calibrated /> },
  {
    label: 'No scale set (px²)',
    node: (
      <WoundSizeChart
        points={[pt(10, 6, 9600, true), pt(10, 20, 11440, true)]}
        calibrated={false}
      />
    ),
  },
  {
    label: 'Many checks (only the newest value labelled)',
    node: <WoundSizeChart points={MANY} calibrated />,
  },
  { label: 'Empty', node: <WoundSizeChart points={[]} calibrated /> },
  { label: 'Loading', node: <WoundSizeChart points={[]} calibrated loading /> },
];

export function ProgressSection() {
  return (
    <GalleryGroup title="Progress">
      <GalleryBlock name="StatTile">
        <div className="w-full">
          <StatStrip label="Wound summary">
            <StatTile label="Wound size trend" value={<AreaTrendBadge trend="decreasing" />} />
            <StatTile
              label="Area"
              value={`${FIRST} → ${LATEST}`}
              aside={<AreaDeltaChip delta={-8.4} calibrated />}
              caption={`${changeSinceLabel(BASELINE, NOW)}: ${formatChangeSince(-0.3333)}`}
            />
            <StatTile
              label="Checks tracked"
              value="6 checks"
              caption={`${formatDayMonth(BASELINE)} – ${formatDate(NOW)}`}
            />
          </StatStrip>
        </div>
        <div className="w-full">
          <StatStrip label="Wound summary, one check">
            <StatTile label="Wound size trend" value={<AreaTrendBadge trend="notEnoughData" />} />
            <StatTile label="Area" value={null} />
            <StatTile label="Checks tracked" value="1 check" caption={null} />
          </StatStrip>
        </div>
        <StatTile label="Standalone" value="12" caption="With a caption" />
      </GalleryBlock>
      <GalleryBlock name="WoundSizeChart">
        {CHART_STATES.map(({ label, node }) => (
          <div
            key={label}
            className="flex w-full flex-col gap-sm rounded-lg border border-border p-md lg:w-dialog"
          >
            <p className="text-label-sm text-secondary uppercase">{label}</p>
            {node}
          </div>
        ))}
      </GalleryBlock>
    </GalleryGroup>
  );
}
