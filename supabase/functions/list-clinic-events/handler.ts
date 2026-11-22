/**
 * list-clinic-events (plan §6 B; decision 6): read-only list of the clinic's
 * Google Calendar events for the doctor website's Appointments screen.
 *
 * - Input: POST `{ from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' }`, Malaysia dates,
 *   at most 90 days (inclusive), as the website's `calendarRange` sends.
 * - Auth: the caller's JWT is resolved to a user, then `is_doctor()` (an
 *   active `doctors` row) must be true; otherwise 401 / 403.
 * - Google: `events.list` with singleEvents, orderBy=startTime,
 *   timeZone=Asia/Kuala_Lumpur. No inserts, patches or deletes.
 * - Output: `{ events: [{ eventId, start, end, title, status, meetLink,
 *   attendeeEmails, appointmentId, appointmentStatus }] }`. `appointmentId`
 *   and `appointmentStatus` (the stored value, 'confirmed' / 'cancelled',
 *   passed through unchanged) come from the `appointments` row with that
 *   `google_event_id`, read with the caller's own RLS (doctors read all).
 *   The website merges these with the table rows (plan §6 merging).
 * - No database writes; nothing is logged.
 *
 * Plain TypeScript with injected dependencies, so the logic is unit-tested
 * in Vitest (tests/listClinicEvents.test.ts); `index.ts` wires Deno,
 * supabase-js and fetch.
 */

export const TIME_ZONE = 'Asia/Kuala_Lumpur';
export const MAX_DAYS = 90;
// 10 × 250 events: far above one clinic's 90 days. Events past the cap would
// leave their appointments flagged "Not found in Google Calendar".
const MAX_PAGES = 10;

export interface GoogleEvent {
  id?: string;
  status?: string;
  summary?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  hangoutLink?: string;
  conferenceData?: { entryPoints?: { entryPointType?: string; uri?: string }[] };
  attendees?: { email?: string }[];
}

export interface GooglePage {
  items?: GoogleEvent[];
  nextPageToken?: string;
}

export interface ClinicEvent {
  eventId: string;
  start: string;
  end: string | null;
  title: string | null;
  status: string | null;
  meetLink: string | null;
  attendeeEmails: string[];
  appointmentId: string | null;
  appointmentStatus: string | null;
}

export interface Deps {
  /** The signed-in user's id for this JWT, or null. */
  userIdFor(jwt: string): Promise<string | null>;
  /** `public.is_doctor()` as the caller (true only for an active doctor). */
  isDoctor(jwt: string): Promise<boolean>;
  /** Appointment rows (as the caller) whose google_event_id is in the list. */
  appointmentsFor(
    jwt: string,
    eventIds: string[],
  ): Promise<{ id: string | number; status: string; google_event_id: string }[]>;
  /** One page of Google `events.list` for the clinic calendar. */
  listEvents(params: Record<string, string>): Promise<GooglePage>;
}

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Days from `from` to `to`, both counted; null when either isn't a real date. */
export function inclusiveDays(from: string, to: string): number | null {
  if (!DATE.test(from) || !DATE.test(to)) return null;
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  // Reject rolled-over dates such as 2026-02-31.
  if (new Date(a).toISOString().slice(0, 10) !== from) return null;
  if (new Date(b).toISOString().slice(0, 10) !== to) return null;
  return Math.round((b - a) / 86_400_000) + 1;
}

const nextDay = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** Malaysia has no daylight saving: always UTC+8. */
const mytMidnight = (day: string) => `${day}T00:00:00+08:00`;

const when = (t: GoogleEvent['start']) => t?.dateTime ?? (t?.date ? mytMidnight(t.date) : null);

const text = (v: string | undefined) => (v && v.trim() !== '' ? v.trim() : null);

const meetLinkOf = (e: GoogleEvent) =>
  text(e.hangoutLink) ??
  text(e.conferenceData?.entryPoints?.find((p) => p.entryPointType === 'video')?.uri);

export async function handle(req: Request, deps: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  // "Verify JWT" lets the anon key through (it is a valid JWT), so resolve
  // the token to a real user, as book-slot does.
  const userId = jwt ? await deps.userIdFor(jwt).catch(() => null) : null;
  if (!userId) return json({ error: 'Not signed in' }, 401);
  // A failed check is a server problem (502), not "not a doctor" (403).
  const doctor = await deps.isDoctor(jwt).catch(() => null);
  if (doctor === null) return json({ error: 'Doctor check unavailable' }, 502);
  if (!doctor) return json({ error: 'Doctors only' }, 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Body must be JSON: { from, to }' }, 400);
  }
  const { from, to } = (body ?? {}) as { from?: unknown; to?: unknown };
  const days = typeof from === 'string' && typeof to === 'string' ? inclusiveDays(from, to) : null;
  if (days === null || days < 1) {
    return json({ error: 'from and to must be dates (YYYY-MM-DD), from ≤ to' }, 400);
  }
  if (days > MAX_DAYS) return json({ error: `At most ${MAX_DAYS} days` }, 400);

  let items: GoogleEvent[] = [];
  try {
    let pageToken: string | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const params: Record<string, string> = {
        timeMin: mytMidnight(from as string),
        timeMax: mytMidnight(nextDay(to as string)),
        singleEvents: 'true',
        orderBy: 'startTime',
        timeZone: TIME_ZONE,
        maxResults: '250',
      };
      if (pageToken) params.pageToken = pageToken;
      const res = await deps.listEvents(params);
      items = items.concat(res.items ?? []);
      pageToken = res.nextPageToken;
      if (!pageToken) break;
    }
  } catch {
    // The website shows "Google Calendar sync error" with Retry (decision 12).
    return json({ error: 'Google Calendar unavailable', code: 'calendar_unavailable' }, 502);
  }

  const withIds = items.filter((e): e is GoogleEvent & { id: string } => !!e.id && !!when(e.start));
  const rows =
    withIds.length === 0
      ? []
      : await deps
          .appointmentsFor(
            jwt,
            withIds.map((e) => e.id),
          )
          .catch(() => null);
  if (rows === null) return json({ error: 'Appointments unavailable' }, 502);
  const byEvent = new Map(rows.map((r) => [r.google_event_id, r]));

  const events: ClinicEvent[] = withIds.map((e) => {
    const row = byEvent.get(e.id);
    return {
      eventId: e.id,
      start: when(e.start)!,
      end: when(e.end),
      title: text(e.summary),
      status: text(e.status),
      meetLink: meetLinkOf(e),
      attendeeEmails: (e.attendees ?? [])
        .map((a) => text(a.email))
        .filter((m): m is string => m !== null),
      appointmentId: row ? String(row.id) : null,
      appointmentStatus: row ? row.status : null,
    };
  });
  return json({ events }, 200);
}
