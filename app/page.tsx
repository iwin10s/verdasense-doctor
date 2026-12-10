import { redirect } from 'next/navigation';

/**
 * "/" has no page of its own. With DATA_SOURCE=supabase the proxy redirects
 * first (an active doctor → /patients, anyone else → /sign-in; see
 * data/server/proxySession.ts). This is the fallback for the other builds:
 * sample data has its sample doctor signed in, and a build without a data
 * source has no session.
 */
export default function Home() {
  redirect(process.env.DATA_SOURCE === 'sample' ? '/patients' : '/sign-in');
}
