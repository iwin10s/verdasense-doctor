/**
 * Sidebar (Stitch shell): brand, main navigation, and the signed-in doctor
 * with a labelled "Sign out" below the name (owner decision, 23 Nov 2026;
 * Stitch puts it beside the name). The active item is filled primary and marked
 * aria-current="page". Names arrive formatted (formatDoctorName); a missing
 * specialty hides its line.
 */
import type { LucideIcon } from 'lucide-react';
import { LogOut } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  active?: boolean;
}

export interface SidebarProps {
  items: readonly NavItem[];
  /** Brand logo (decorative); text only when absent. */
  logoSrc?: string | null;
  doctor: {
    name: string | null;
    specialty?: string | null;
    initials?: string | null;
    photoUrl?: string | null;
  };
  onSignOut: () => void;
}

export function Sidebar({ items, doctor, onSignOut, logoSrc }: SidebarProps) {
  return (
    <aside className="sticky top-none flex h-screen w-sidebar shrink-0 flex-col justify-between border-r border-border bg-surface p-page">
      <div className="flex flex-col gap-lg">
        <div className="flex items-center gap-smd">
          {logoSrc && (
            <Image
              src={logoSrc}
              alt=""
              aria-hidden
              width={32}
              height={32}
              unoptimized
              className="size-avatar-sm shrink-0"
            />
          )}
          <div className="flex flex-col">
            <span className="text-body-md font-semibold text-heading">VerdaSense Clinic</span>
            <span className="text-label-sm text-secondary">Clinic Portal</span>
          </div>
        </div>
        <nav aria-label="Main">
          <ul className="flex flex-col gap-xs">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-touch items-center gap-smd rounded-lg px-smd text-label-md',
                      item.active
                        ? 'bg-primary text-on-primary'
                        : 'text-secondary hover:bg-surface-subtle hover:text-body',
                    )}
                  >
                    <Icon aria-hidden className="size-icon-md" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      <div className="flex flex-col items-start gap-xs border-t border-divider pt-md">
        <div className="flex w-full min-w-none items-center gap-sm">
          <Avatar
            size="sm"
            label={doctor.name ?? 'Signed-in doctor'}
            initials={doctor.initials}
            photoUrl={doctor.photoUrl}
          />
          <div className="flex min-w-none flex-col">
            {doctor.name && (
              <span className="truncate text-label-md text-heading">{doctor.name}</span>
            )}
            {doctor.specialty && (
              <span className="truncate text-label-sm text-secondary">{doctor.specialty}</span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="-ml-xs flex min-h-touch items-center gap-2xs rounded-lg px-xs text-label-md text-secondary hover:text-danger focus-visible:outline-2 focus-visible:outline-primary"
        >
          <LogOut aria-hidden className="size-icon-sm" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
