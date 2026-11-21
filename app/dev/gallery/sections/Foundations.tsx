'use client';

import {
  CalendarCheck,
  CalendarDays,
  Check,
  Clock,
  Plus,
  RefreshCw,
  TriangleAlert,
  XCircle,
} from 'lucide-react';

import { GalleryBlock, GalleryGroup } from '@/app/dev/gallery/GalleryBlock';
import {
  Avatar,
  Button,
  Card,
  InfoBanner,
  SectionHeader,
  Skeleton,
  StateView,
  StatusChip,
} from '@/components';

const noop = () => {};

// Neutral sample photo for the gallery: a flat placeholder, not a real person.
const SAMPLE_PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#BFDBFE"/><circle cx="24" cy="19" r="9" fill="#2563EB"/><rect x="10" y="32" width="28" height="14" rx="7" fill="#2563EB"/></svg>',
  );

export function FoundationsSection() {
  return (
    <GalleryGroup title="Foundations">
      <GalleryBlock name="Button">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="tonal">Tonal</Button>
        <Button variant="text">Text</Button>
        <Button variant="destructive">Destructive</Button>
        <Button size="sm" icon={Plus}>
          Small with icon
        </Button>
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
        <div className="w-panel">
          <Button fullWidth>Full width</Button>
        </div>
      </GalleryBlock>
      <GalleryBlock name="Card">
        <Card className="w-dialog">Padding md</Card>
        <Card padding="lg" className="w-dialog">
          Padding lg
        </Card>
        <Card padding="none" className="w-dialog">
          Padding none
        </Card>
      </GalleryBlock>
      <GalleryBlock name="StatusChip">
        <StatusChip tone="success" icon={Check} label="Note added" />
        <StatusChip tone="warning" icon={TriangleAlert} label="Not found in Google Calendar" />
        <StatusChip tone="danger" icon={XCircle} label="Cancelled" />
        <StatusChip tone="primary" icon={CalendarCheck} label="Confirmed" />
        <StatusChip tone="neutral" icon={Clock} label="Awaiting review" />
      </GalleryBlock>
      <GalleryBlock name="Avatar">
        <Avatar size="sm" label="Aisyah Rahman" initials="AR" />
        <Avatar size="md" label="Daniel Tan" initials="DT" />
        <Avatar size="lg" label="Priya Nair" initials="PN" />
        <Avatar size="md" label="Calendar event" icon={CalendarDays} />
        <Avatar label="Photo" photoUrl={SAMPLE_PHOTO} />
        <Avatar label="No name" initials={null} />
      </GalleryBlock>
      <GalleryBlock name="Skeleton">
        <div className="flex w-panel flex-col gap-sm">
          <Skeleton shape="text" />
          <Skeleton shape="row" />
          <Skeleton shape="circle" />
        </div>
        <div className="w-panel">
          <Skeleton shape="chart" />
        </div>
      </GalleryBlock>
      <GalleryBlock name="InfoBanner">
        <div className="flex w-content max-w-full flex-col gap-sm">
          <InfoBanner tone="info">AI-generated. Review before advising the patient.</InfoBanner>
          <InfoBanner tone="success" title="Saved">
            The patient can see this note in their app.
          </InfoBanner>
          <InfoBanner tone="warning">Tissue breakdown unavailable for this check.</InfoBanner>
          <InfoBanner
            tone="danger"
            title="Couldn't load the calendar"
            action={{ label: 'Try again', onClick: noop }}
          >
            Showing appointments from VerdaSense only.
          </InfoBanner>
        </div>
      </GalleryBlock>
      <GalleryBlock name="StateView">
        <Card className="w-panel">
          <StateView kind="loading" title="Loading patients" />
        </Card>
        <Card className="w-panel">
          {/* size lg + a quiet text action (Patients: no matches) */}
          <StateView
            kind="empty"
            size="lg"
            title="No patients match 'Xu'"
            message="Check the spelling, or try another part of the name."
            action={{ label: 'Clear search', icon: RefreshCw, variant: 'text', onClick: noop }}
          />
        </Card>
        <Card className="w-panel">
          <StateView
            kind="empty"
            title="No patients yet"
            message="Patients appear here once they register with your clinic."
          />
        </Card>
        <Card className="w-panel">
          <StateView
            kind="error"
            title="Couldn't load patients"
            message="Check your connection and try again."
            action={{ label: 'Retry', icon: RefreshCw, onClick: noop }}
          />
        </Card>
        <Card className="w-panel">
          <StateView
            kind="success"
            title="Check your email"
            message="We sent a reset link to doctor.a@example.test."
          />
        </Card>
      </GalleryBlock>
      <GalleryBlock name="SectionHeader">
        <div className="flex w-dialog flex-col gap-lg">
          <SectionHeader title="Previous notes" overline="Notes" trailing="3 notes" />
          <SectionHeader
            title="Checks"
            trailing={
              <Button variant="text" size="sm">
                View all
              </Button>
            }
          />
          <SectionHeader title="Title only" />
        </div>
      </GalleryBlock>
    </GalleryGroup>
  );
}
