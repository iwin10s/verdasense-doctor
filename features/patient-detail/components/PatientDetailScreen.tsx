'use client';

/**
 * Patient detail (Stitch "Patient Detail – …"): breadcrumbs, the patient
 * strip, wound-site chips and the Checks / Progress / Notes tabs. Tab, site
 * and check live in the URL (architecture §2.8); live checks update in place
 * with a Toast and never change what's selected (§2.9).
 */
import { RotateCcw } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Breadcrumbs, ChipGroup, Skeleton, StateView, Tabs } from '@/components';
import { DataError } from '@/data/types';
import { ChecksTab } from '@/features/patient-detail/components/ChecksTab';
import { NotesTab } from '@/features/patient-detail/components/NotesTab';
import { PatientHeaderCard } from '@/features/patient-detail/components/PatientHeaderCard';
import { ProgressTab } from '@/features/patient-detail/components/ProgressTab';
import { detailCopy as copy } from '@/features/patient-detail/copy';
import { useLiveChecks } from '@/features/patient-detail/hooks/useLiveChecks';
import { useLiveNotes } from '@/features/patient-detail/hooks/useLiveNotes';
import { usePatientBundle } from '@/features/patient-detail/hooks/usePatientDetail';
import { pickSite, siteOptions, sitesOf } from '@/features/patient-detail/model';
import { UnsavedNoteProvider, useUnsavedNote } from '@/features/patient-detail/unsavedNote';
import { woundSiteLabel, woundSiteOf } from '@/lib/measurement';

const TABS = ['checks', 'progress', 'notes'] as const;
type Tab = (typeof TABS)[number];

export function PatientDetailScreen({ patientId }: { patientId: string }) {
  return (
    <UnsavedNoteProvider>
      <PatientDetailContent patientId={patientId} />
    </UnsavedNoteProvider>
  );
}

function PatientDetailContent({ patientId }: { patientId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: Tab = TABS.find((t) => t === params.get('tab')) ?? 'checks';
  const bundle = usePatientBundle(patientId);

  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const current = bundle.data ? pickSite(sitesOf(bundle.data.checks), params.get('site')) : null;
  // User actions that would replace the composer ask first (unsavedNote.tsx).
  const { confirm } = useUnsavedNote();
  const go = (changes: Record<string, string | null>) => confirm(() => setParams(changes));

  useLiveChecks(patientId, bundle.data?.patient.name ?? null, {
    // Before the new check lands, pin what's shown (site and check) in the URL,
    // so the refresh can't move the selection to the new newest check.
    onArrive: () => {
      if (!current) return;
      const pin: Record<string, string> = {};
      if (!params.get('site')) pin.site = current.site;
      if (!params.get('check')) pin.check = current.checks[0]!.id;
      if (Object.keys(pin).length > 0) setParams(pin);
    },
    onView: (check) => go({ tab: null, site: woundSiteOf(check), check: check.id }),
  });

  useLiveNotes(patientId, bundle.data?.patient.name ?? null, bundle.data?.me.id ?? null, (id) => {
    const check = bundle.data?.checks.find((c) => c.id === id);
    if (check) go({ tab: 'notes', site: woundSiteOf(check), check: check.id });
  });

  const crumbs = [
    { label: copy.breadcrumbRoot, href: '/patients' },
    { label: bundle.data?.patient.name ?? copy.unnamedPatient },
  ];

  if (bundle.isError) {
    const notFound = bundle.error instanceof DataError && bundle.error.kind === 'NotFound';
    return (
      <div className="rounded-lg border border-border bg-surface">
        {notFound ? (
          <StateView
            kind="empty"
            layout="page"
            title={copy.notFound.title}
            message={copy.notFound.message}
            action={{
              label: copy.notFound.back,
              variant: 'text',
              onClick: () => router.push('/patients'),
            }}
          />
        ) : (
          <StateView
            kind="error"
            layout="page"
            title={copy.error.title}
            message={copy.error.message}
            action={{
              label: copy.error.retry,
              icon: RotateCcw,
              onClick: () => void bundle.refetch(),
            }}
          />
        )}
      </div>
    );
  }

  if (bundle.isPending) {
    return (
      <div aria-busy className="flex flex-col gap-md">
        <Skeleton shape="text" className="w-list-col" />
        <Skeleton shape="row" className="h-avatar-lg" />
        <div className="flex flex-col gap-md lg:flex-row">
          <Skeleton shape="card" className="shrink-0 lg:w-list-col" />
          <Skeleton shape="card" className="flex-1" />
        </div>
      </div>
    );
  }

  const { patient, checks, notes, doctors, clinic } = bundle.data;
  const sites = sitesOf(checks);
  const site = pickSite(sites, params.get('site'));
  const woundsSummary =
    sites.length > 0
      ? `${sites.length} (${sites.map((s) => woundSiteLabel(s.site)).join(', ')})`
      : null;
  const selectedId = params.get('check') ?? site?.checks[0]?.id ?? '';

  return (
    <div className="flex flex-col gap-md">
      <Breadcrumbs items={crumbs} />
      <PatientHeaderCard patient={patient} clinic={clinic} woundsSummary={woundsSummary} />
      {site ? (
        <>
          <ChipGroup
            label={copy.sitesLabel}
            options={siteOptions(sites)}
            value={site.site}
            onChange={(id) => go({ site: id, check: null })}
          />
          <Tabs
            label={copy.tabsLabel}
            value={tab}
            onChange={(t) => go({ tab: t === 'checks' ? null : t })}
            items={TABS.map((t) => ({ id: t, label: copy.tabs[t] }))}
          />
          {tab === 'checks' ? (
            <ChecksTab
              patientId={patientId}
              site={site}
              notes={notes}
              doctors={doctors}
              selectedId={selectedId}
              onSelect={(id) => go({ site: site.site, check: id })}
            />
          ) : tab === 'progress' ? (
            <ProgressTab patientId={patientId} site={site} now={bundle.data.now} />
          ) : (
            <NotesTab
              patientId={patientId}
              patientName={patient.name ?? copy.unnamedPatient}
              site={site}
              notes={notes}
              doctors={doctors}
              me={bundle.data.me}
              selectedId={selectedId}
              onSelect={(id) => go({ site: site.site, check: id })}
            />
          )}
        </>
      ) : (
        <div className="rounded-lg border border-border bg-surface">
          <StateView
            kind="empty"
            size="lg"
            title={copy.noChecks.title}
            message={copy.noChecks.message}
          />
        </div>
      )}
    </div>
  );
}
