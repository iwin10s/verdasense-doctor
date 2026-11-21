/** TopBar (Stitch shell): the page title and optional trailing content, 64px high. */
import type { ReactNode } from 'react';

export function TopBar({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <header className="sticky top-none z-10 flex h-topbar items-center justify-between border-b border-border bg-surface px-xl">
      <p className="text-headline-sm text-heading">{title}</p>
      {trailing}
    </header>
  );
}
