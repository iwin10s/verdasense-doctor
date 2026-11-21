/** Live changes (Supabase Realtime later; the sample "Fire live event" now). */
import type { LiveEvent } from '@/data/types';

export interface LiveFeed {
  /** Calls `listener` for each change; returns the unsubscribe function. */
  subscribe(listener: (event: LiveEvent) => void): () => void;
}
