/**
 * Supabase Realtime → LiveEvent (architecture §2.9; plan §5.3; decision 28.2).
 * One channel per subscriber, listening to the three tables migration 0004
 * publishes. Realtime applies RLS, so a doctor receives every clinic change.
 * Features invalidate their queries on an event; the doctor's context (the
 * selected check, an open panel, a note being written) never changes.
 * A row that doesn't parse is skipped silently: nothing is logged.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { parseWoundRow } from '@/data/checks';
import type { LiveFeed } from '@/data/realtime';
import type { LiveEvent } from '@/data/types';

type Row = Record<string, unknown>;
interface Change {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Row;
}

const id = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : null);

/** Pure: one Realtime change → a LiveEvent, or null to ignore it. */
export function toLiveEvent(table: string, change: Change): LiveEvent | null {
  const row = change.new ?? {};
  try {
    if (table === 'wounds' && change.eventType === 'INSERT') {
      return { kind: 'check-added', check: parseWoundRow(row) };
    }
    if (table === 'appointments' && change.eventType !== 'DELETE') {
      const appointmentId = id(row.id);
      const patientId = id(row.user_id);
      if (!appointmentId || !patientId) return null;
      return {
        kind: 'appointment-changed',
        appointmentId,
        patientId,
        change: change.eventType === 'INSERT' ? 'inserted' : 'updated',
      };
    }
    if (table === 'doctor_notes' && change.eventType !== 'DELETE') {
      const noteId = id(row.id);
      const checkId = id(row.wound_id);
      const patientId = id(row.patient_id);
      const editorId = id(row.updated_by) ?? id(row.doctor_id);
      if (!noteId || !checkId || !patientId || !editorId) return null;
      return { kind: 'note-changed', noteId, checkId, patientId, editorId };
    }
  } catch {
    return null;
  }
  return null;
}

const TABLES = ['wounds', 'appointments', 'doctor_notes'] as const;
let channelCount = 0;

export function liveFeed(client: SupabaseClient): LiveFeed {
  return {
    subscribe(listener) {
      let channel = client.channel(`clinic-live-${++channelCount}`);
      for (const table of TABLES) {
        channel = channel.on(
          'postgres_changes' as never,
          { event: '*', schema: 'public', table },
          (change: Change) => {
            const event = toLiveEvent(table, change);
            if (event) listener(event);
          },
        );
      }
      channel.subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}
