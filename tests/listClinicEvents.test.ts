import { describe, expect, it, vi } from 'vitest';

import {
  type Deps,
  type GooglePage,
  handle,
  inclusiveDays,
} from '@/supabase/functions/list-clinic-events/handler';

const JWT = 'doctor-jwt';

function deps(over: Partial<Deps> = {}): Deps & { [K in keyof Deps]: ReturnType<typeof vi.fn> } {
  return {
    userIdFor: vi.fn(async () => 'u-doctor'),
    isDoctor: vi.fn(async () => true),
    appointmentsFor: vi.fn(async () => [
      { id: 7, status: 'confirmed', google_event_id: 'ev-booked' },
      { id: 'a-9', status: 'cancelled', google_event_id: 'ev-cancelled' },
    ]),
    listEvents: vi.fn(async (): Promise<GooglePage> => ({
      items: [
        {
          id: 'ev-booked',
          status: 'confirmed',
          summary: ' Wound review ',
          start: { dateTime: '2026-11-24T09:00:00+08:00' },
          end: { dateTime: '2026-11-24T10:00:00+08:00' },
          conferenceData: {
            entryPoints: [
              { entryPointType: 'phone', uri: 'tel:+0' },
              { entryPointType: 'video', uri: 'https://meet.google.com/abc-defg-hij' },
            ],
          },
          attendees: [{ email: 'patient@example.test' }, {}],
        },
        {
          id: 'ev-staff',
          summary: 'Department clinical review',
          start: { date: '2026-11-25' },
          end: { date: '2026-11-26' },
        },
        {
          id: 'ev-cancelled',
          status: 'cancelled',
          start: { dateTime: '2026-11-26T11:00:00+08:00' },
        },
        { id: 'ev-no-start' },
      ],
    })),
    ...over,
  } as never;
}

const post = (body: unknown, auth: string | null = `Bearer ${JWT}`, method = 'POST') =>
  new Request('https://fn.example.test/list-clinic-events', {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });

const RANGE = { from: '2026-10-23', to: '2027-01-20' }; // 90 days, as calendarRange sends

describe('list-clinic-events', () => {
  it('OPTIONS answers the CORS preflight without auth', async () => {
    const d = deps();
    const res = await handle(post(null, null, 'OPTIONS'), d);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Headers')).toMatch(/authorization/);
    expect(d.userIdFor).not.toHaveBeenCalled();
  });

  it('only POST', async () => {
    expect((await handle(post(null, `Bearer ${JWT}`, 'GET'), deps())).status).toBe(405);
  });

  it('401 without a token, or when the token is not a user (anon key)', async () => {
    expect((await handle(post(RANGE, null), deps())).status).toBe(401);
    const anon = deps({ userIdFor: vi.fn(async () => null) });
    expect((await handle(post(RANGE), anon)).status).toBe(401);
    const broken = deps({ userIdFor: vi.fn(async () => Promise.reject(new Error('x'))) });
    expect((await handle(post(RANGE), broken)).status).toBe(401);
  });

  it('403 for a signed-in patient or an inactive doctor; Google is never called', async () => {
    const d = deps({ isDoctor: vi.fn(async () => false) });
    const res = await handle(post(RANGE), d);
    expect(res.status).toBe(403);
    expect(d.isDoctor).toHaveBeenCalledWith(JWT);
    expect(d.listEvents).not.toHaveBeenCalled();
    expect(d.appointmentsFor).not.toHaveBeenCalled();
  });

  it('502 when the doctor check itself fails (not a 403)', async () => {
    const d = deps({ isDoctor: vi.fn(async () => Promise.reject(new Error('db'))) });
    expect((await handle(post(RANGE), d)).status).toBe(502);
    expect(d.listEvents).not.toHaveBeenCalled();
  });

  it.each([
    ['not JSON', '{'],
    ['missing dates', {}],
    ['bad format', { from: '2026-11-1', to: '2026-11-30' }],
    ['rolled-over date', { from: '2026-02-31', to: '2026-03-10' }],
    ['to before from', { from: '2026-11-30', to: '2026-11-01' }],
    ['91 days', { from: '2026-10-22', to: '2027-01-20' }],
  ])('400 for %s', async (_, body) => {
    const d = deps();
    expect((await handle(post(body), d)).status).toBe(400);
    expect(d.listEvents).not.toHaveBeenCalled();
  });

  it('counts days inclusively; 90 is the most', () => {
    expect(inclusiveDays('2026-11-22', '2026-11-22')).toBe(1);
    expect(inclusiveDays(RANGE.from, RANGE.to)).toBe(90);
    expect(inclusiveDays('2026-13-01', '2026-13-02')).toBeNull();
  });

  it('asks Google read-only for the Malaysia-day range', async () => {
    const d = deps();
    expect((await handle(post(RANGE), d)).status).toBe(200);
    expect(d.listEvents).toHaveBeenCalledWith({
      timeMin: '2026-10-23T00:00:00+08:00',
      timeMax: '2027-01-21T00:00:00+08:00',
      singleEvents: 'true',
      orderBy: 'startTime',
      timeZone: 'Asia/Kuala_Lumpur',
      maxResults: '250',
    });
  });

  it('returns events with the stored appointment id and status (lowercase, unchanged)', async () => {
    const d = deps();
    const res = await handle(post(RANGE), d);
    const { events } = await res.json();
    expect(d.appointmentsFor).toHaveBeenCalledWith(JWT, ['ev-booked', 'ev-staff', 'ev-cancelled']);
    expect(events).toEqual([
      {
        eventId: 'ev-booked',
        start: '2026-11-24T09:00:00+08:00',
        end: '2026-11-24T10:00:00+08:00',
        title: 'Wound review',
        status: 'confirmed',
        meetLink: 'https://meet.google.com/abc-defg-hij',
        attendeeEmails: ['patient@example.test'],
        appointmentId: '7',
        appointmentStatus: 'confirmed',
      },
      {
        eventId: 'ev-staff',
        start: '2026-11-25T00:00:00+08:00',
        end: '2026-11-26T00:00:00+08:00',
        title: 'Department clinical review',
        status: null,
        meetLink: null,
        attendeeEmails: [],
        appointmentId: null,
        appointmentStatus: null,
      },
      {
        eventId: 'ev-cancelled',
        start: '2026-11-26T11:00:00+08:00',
        end: null,
        title: null,
        status: 'cancelled',
        meetLink: null,
        attendeeEmails: [],
        appointmentId: 'a-9',
        appointmentStatus: 'cancelled',
      },
    ]);
  });

  it('prefers hangoutLink for the Meet link', async () => {
    const d = deps({
      listEvents: vi.fn(async () => ({
        items: [
          {
            id: 'e',
            start: { dateTime: '2026-11-24T09:00:00+08:00' },
            hangoutLink: 'https://meet.google.com/xyz',
          },
        ],
      })),
      appointmentsFor: vi.fn(async () => []),
    });
    const { events } = await (await handle(post(RANGE), d)).json();
    expect(events[0].meetLink).toBe('https://meet.google.com/xyz');
  });

  it('follows nextPageToken', async () => {
    const listEvents = vi
      .fn()
      .mockResolvedValueOnce({
        items: [{ id: 'p1', start: { dateTime: '2026-11-24T09:00:00+08:00' } }],
        nextPageToken: 'n2',
      })
      .mockResolvedValueOnce({
        items: [{ id: 'p2', start: { dateTime: '2026-11-25T09:00:00+08:00' } }],
      });
    const d = deps({ listEvents, appointmentsFor: vi.fn(async () => []) });
    const { events } = await (await handle(post(RANGE), d)).json();
    expect(listEvents).toHaveBeenCalledTimes(2);
    expect(listEvents.mock.calls[1]![0]).toMatchObject({ pageToken: 'n2' });
    expect(events.map((e: { eventId: string }) => e.eventId)).toEqual(['p1', 'p2']);
  });

  it('no events: no appointments query, empty list', async () => {
    const d = deps({ listEvents: vi.fn(async () => ({})) });
    const res = await handle(post(RANGE), d);
    expect(await res.json()).toEqual({ events: [] });
    expect(d.appointmentsFor).not.toHaveBeenCalled();
  });

  it('502 calendar_unavailable when Google fails; the error has no detail', async () => {
    const d = deps({ listEvents: vi.fn(async () => Promise.reject(new Error('token expired'))) });
    const res = await handle(post(RANGE), d);
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({
      error: 'Google Calendar unavailable',
      code: 'calendar_unavailable',
    });
  });

  it('502 when the appointments read fails', async () => {
    const d = deps({ appointmentsFor: vi.fn(async () => Promise.reject(new Error('rls'))) });
    expect((await handle(post(RANGE), d)).status).toBe(502);
  });

  it('the website parser accepts the output', async () => {
    const { parseCalendarEvent } = await import('@/data/calendar');
    const { events } = await (await handle(post(RANGE), deps())).json();
    const parsed = events.map(parseCalendarEvent);
    expect(parsed[0]).toMatchObject({ eventId: 'ev-booked', appointmentId: '7', cancelled: false });
    expect(parsed[2]).toMatchObject({ cancelled: true });
  });
});
