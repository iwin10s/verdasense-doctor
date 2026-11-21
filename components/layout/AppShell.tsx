/**
 * AppShell (mirrors the app's AppShell): sidebar on the left, top bar and the
 * page content on the right. Owns the dashboard's <main> landmark.
 */
import type { ReactNode } from 'react';

export function AppShell({
  sidebar,
  topBar,
  children,
}: {
  sidebar: ReactNode;
  topBar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-canvas">
      {sidebar}
      <div className="flex min-w-none flex-1 flex-col">
        {topBar}
        <main className="flex flex-1 flex-col gap-lg p-lg">{children}</main>
      </div>
    </div>
  );
}
