'use client';

/**
 * The signed-in dashboard frame (architecture §3): AppShell with the sidebar
 * (current section from the URL, the signed-in doctor) and the top bar title.
 * Providers for TanStack Query and Toasts live here, once for all screens.
 */
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { CalendarDays, Users } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';

import { AppShell, Sidebar, ToastProvider, TopBar } from '@/components';
import { repositories } from '@/data/source';
import { shellCopy } from '@/features/shell/copy';
import { sessionKeys } from '@/features/shell/queries';
import { formatDoctorName, initialsOf } from '@/lib/format';
import { guardedLeave } from '@/lib/leaveGuard';
import { clearAllDrafts } from '@/lib/noteDrafts';

const SECTIONS = [
  { href: '/patients', label: shellCopy.sections.patients, icon: Users },
  { href: '/appointments', label: shellCopy.sections.appointments, icon: CalendarDays },
] as const;

function ShellFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const doctor = useQuery({
    queryKey: sessionKeys.doctor,
    queryFn: async () => (await repositories()).session.currentDoctor(),
    retry: false,
  });
  const section = SECTIONS.find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
  const name = formatDoctorName(doctor.data?.displayName);
  return (
    <AppShell
      sidebar={
        <Sidebar
          logoSrc={process.env.HAS_LOGO === '1' ? '/logo/logo.webp' : null}
          items={SECTIONS.map((s) => ({ ...s, active: s === section }))}
          doctor={{
            name,
            specialty: doctor.data?.specialty ?? null,
            initials: initialsOf(doctor.data?.displayName),
            photoUrl: doctor.data?.photoUrl ?? null,
          }}
          onSignOut={() =>
            // A screen with unsaved work (a note) asks first (lib/leaveGuard).
            guardedLeave(async () => {
              clearAllDrafts(); // no note draft outlives the session (decision 37)
              await (await repositories()).session.signOut();
              router.push('/sign-in'); // FR_DAU_05
            })
          }
        />
      }
      topBar={
        <TopBar
          title={
            /^\/patients\/[^/]+/.test(pathname)
              ? shellCopy.patientDetail
              : (section?.label ?? shellCopy.product)
          }
        />
      }
    >
      {children}
    </AppShell>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <ShellFrame>{children}</ShellFrame>
      </ToastProvider>
    </QueryClientProvider>
  );
}
