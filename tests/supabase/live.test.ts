import { describe, expect, it, vi } from 'vitest';

import { liveFeed, toLiveEvent } from '@/data/supabase/live';

import { fakeClient } from './fakeClient';

const WOUND = { id: 41, user_id: 'p-1', image_url: 'a.jpg', created_at: '2026-11-22T02:00:00Z' };

describe('Supabase realtime → LiveEvent', () => {
  it('a new wounds row is check-added; updates and deletes are ignored', () => {
    expect(toLiveEvent('wounds', { eventType: 'INSERT', new: WOUND })).toMatchObject({
      kind: 'check-added',
      check: { id: '41', patientId: 'p-1' },
    });
    expect(toLiveEvent('wounds', { eventType: 'UPDATE', new: WOUND })).toBeNull();
    expect(toLiveEvent('wounds', { eventType: 'INSERT', new: { id: 1 } })).toBeNull();
  });

  it('appointments insert/update → appointment-changed', () => {
    const row = { id: 7, user_id: 'p-1', status: 'cancelled' };
    expect(toLiveEvent('appointments', { eventType: 'INSERT', new: row })).toEqual({
      kind: 'appointment-changed',
      appointmentId: '7',
      patientId: 'p-1',
      change: 'inserted',
    });
    expect(toLiveEvent('appointments', { eventType: 'UPDATE', new: row })).toMatchObject({
      change: 'updated',
    });
    expect(toLiveEvent('appointments', { eventType: 'DELETE', new: {} })).toBeNull();
  });

  it('doctor_notes → note-changed with the editor (updated_by, else the author)', () => {
    const note = {
      id: 'n-1',
      wound_id: 41,
      patient_id: 'p-1',
      doctor_id: 'u-doc',
      updated_by: null,
    };
    expect(toLiveEvent('doctor_notes', { eventType: 'INSERT', new: note })).toEqual({
      kind: 'note-changed',
      noteId: 'n-1',
      checkId: '41',
      patientId: 'p-1',
      editorId: 'u-doc',
    });
    expect(
      toLiveEvent('doctor_notes', { eventType: 'UPDATE', new: { ...note, updated_by: 'u-doc2' } }),
    ).toMatchObject({ editorId: 'u-doc2' });
  });

  it('subscribes to the three published tables; unsubscribe removes the channel', () => {
    const { client, raw, channel } = fakeClient(() => ({ data: null, error: null }));
    const listener = vi.fn();
    const stop = liveFeed(client).subscribe(listener);
    expect(channel.handlers.map((h) => h.filter)).toEqual([
      { event: '*', schema: 'public', table: 'wounds' },
      { event: '*', schema: 'public', table: 'appointments' },
      { event: '*', schema: 'public', table: 'doctor_notes' },
    ]);
    expect(channel.subscribe).toHaveBeenCalled();
    channel.handlers[0]!.cb({ eventType: 'INSERT', new: WOUND });
    channel.handlers[1]!.cb({ eventType: 'DELETE', new: {} });
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    expect(raw.removeChannel).toHaveBeenCalledWith(channel);
  });
});
