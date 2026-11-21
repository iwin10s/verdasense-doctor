import type { ReactNode } from 'react';

/** The auth pages: the tint, the card centred (AuthLayout renders the card). */
export default function AuthRouteLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-md">{children}</main>
  );
}
