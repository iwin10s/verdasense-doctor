'use client';

/**
 * Patients (Stitch "Patients" + Empty, Search No Matches, Loading, Error and
 * Real-time Update states). The search text and page live in the URL
 * (architecture §2.8); a live update refreshes the roster in place with a
 * Toast (§2.9) and never resets the search or page.
 */
import { RotateCcw, UserSearch } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { PageHeader, Pagination, SearchField, Skeleton, StateView } from '@/components';
import { RosterTable } from '@/features/patients/components/RosterTable';
import { patientsCopy as copy } from '@/features/patients/copy';
import { useLiveRoster } from '@/features/patients/hooks/useLiveRoster';
import { usePatientRoster } from '@/features/patients/hooks/usePatientRoster';
import { pageOf, ROSTER_PAGE_SIZE, searchRoster } from '@/features/patients/roster';

export function PatientsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.get('q') ?? '';
  const requestedPage = Number(params.get('page') ?? '1');
  // Remounts the search field only when "Clear search" empties it from outside.
  const [searchKey, setSearchKey] = useState(0);
  const roster = usePatientRoster();
  useLiveRoster();

  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  if (roster.isError) {
    return (
      <>
        <PageHeader title={copy.title} />
        <div className="rounded-lg border border-border bg-surface">
          <StateView
            kind="error"
            layout="page"
            title={copy.error.title}
            message={copy.error.message}
            action={{
              label: copy.error.retry,
              icon: RotateCcw,
              onClick: () => void roster.refetch(),
            }}
          />
        </div>
      </>
    );
  }

  const loading = roster.isPending;
  const all = roster.data ?? [];
  const matches = searchRoster(all, query);
  const { rows, page } = pageOf(matches, requestedPage);

  let body;
  if (loading) body = <RosterTable rows={[]} loading onOpen={() => {}} />;
  else if (all.length === 0)
    body = (
      <StateView
        kind="empty"
        size="lg"
        icon={UserSearch}
        title={copy.empty.title}
        message={copy.empty.message}
      />
    );
  else if (matches.length === 0)
    body = (
      <StateView
        kind="empty"
        size="lg"
        icon={UserSearch}
        title={copy.noMatches.title(query.trim())}
        message={copy.noMatches.message}
        action={{
          label: copy.noMatches.clear,
          icon: RotateCcw,
          variant: 'text',
          onClick: () => {
            setSearchKey((k) => k + 1);
            setParams({ q: null, page: null });
          },
        }}
      />
    );
  else body = <RosterTable rows={rows} onOpen={(id) => router.push(`/patients/${id}`)} />;

  return (
    <>
      <PageHeader
        title={copy.title}
        count={
          loading ? (
            <Skeleton shape="text" className="block w-thumb-md" />
          ) : (
            copy.count(matches.length)
          )
        }
      />
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="border-b border-divider p-md">
          <SearchField
            key={searchKey}
            className="w-search"
            label={copy.searchLabel}
            placeholder={copy.searchPlaceholder}
            defaultValue={query}
            onSearch={(value) => setParams({ q: value, page: null })}
          />
        </div>
        {body}
        {loading && (
          <div className="flex items-center justify-between gap-md border-t border-divider px-md py-smd">
            <Skeleton shape="text" className="w-list-col" />
            {/* Previous · 1 2 3 · Next, as in Stitch's loading state. */}
            <span className="flex gap-sm">
              <Skeleton shape="text" className="h-touch w-thumb-md rounded-lg" />
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} shape="text" className="h-touch w-touch rounded-lg" />
              ))}
              <Skeleton shape="text" className="h-touch w-thumb-md rounded-lg" />
            </span>
          </div>
        )}
        {!loading && matches.length > 0 && (
          <div className="border-t border-divider px-md py-smd">
            <Pagination
              page={page}
              pageSize={ROSTER_PAGE_SIZE}
              total={matches.length}
              itemLabel={copy.itemLabel}
              onChange={(p) => setParams({ page: p === 1 ? null : String(p) })}
            />
          </div>
        )}
      </div>
    </>
  );
}
