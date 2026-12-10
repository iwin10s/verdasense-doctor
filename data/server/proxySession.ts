/**
 * Session refresh + route protection for proxy.ts (architecture §2.10),
 * used only with DATA_SOURCE=supabase. RLS stays the real boundary.
 * - "/" → /patients for an active doctor, else → /sign-in (same checks).
 * - Dashboard routes without a session → /sign-in.
 * - Signed in but not an active doctor (is_doctor() false) → signed out,
 *   then /sign-in.
 * - Other routes (sign-in, reset, assets) pass, with the session refreshed.
 */
import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';

export const DASHBOARD_PREFIXES = ['/patients', '/appointments'];

export const isDashboardPath = (pathname: string) =>
  DASHBOARD_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export async function protectSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const home = request.nextUrl.pathname === '/';
  const dashboard = home || isDashboardPath(request.nextUrl.pathname);
  const redirectTo = (pathname: string) => {
    const target = request.nextUrl.clone();
    target.pathname = pathname;
    target.search = '';
    const redirect = NextResponse.redirect(target);
    // Keep any cookie changes (a refresh, or the sign-out) on the redirect.
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  };
  const toSignIn = () => redirectTo('/sign-in');
  // Not configured: never show the dashboard.
  if (!url || !key) return dashboard ? toSignIn() : response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies) {
        for (const { name, value } of cookies) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
      },
    },
  });

  // getUser() checks the token with Supabase Auth (getSession() doesn't).
  const { data } = await supabase.auth.getUser();
  if (!dashboard) return response;
  if (!data.user) return toSignIn();
  const { data: doctor, error } = await supabase.rpc('is_doctor');
  if (error || doctor !== true) {
    await supabase.auth.signOut();
    return toSignIn();
  }
  return home ? redirectTo('/patients') : response;
}
