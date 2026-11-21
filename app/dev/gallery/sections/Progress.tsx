'use client';

import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import { AreaDeltaChip, AreaTrendBadge, StatStrip, StatTile } from '@/components';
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
    </GalleryGroup>
  );
}
