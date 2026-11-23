/**
 * Dev-only controls for sample data: which scenario the sample repositories
 * play (normal / empty clinic / load error / never finishes loading / note
 * save fails) and the
 * "Fire live event" emitter. The scenario comes from the `sample` URL
 * parameter, so each state has a stable URL (/patients?sample=empty) for the
 * fidelity screenshots. Imported only behind DATA_SOURCE=sample.
 */
import type { LiveEvent } from '@/data/types';

/** `save-error`: reads work, saving a note fails (Notes tab error state). */
export const SAMPLE_SCENARIOS = [
  'normal',
  'empty',
  'error',
  'loading',
  'save-error',
  /** Google Calendar call fails; the table still loads (A6). */
  'calendar-error',
  /** /update-password opened from an expired or used reset link. */
  'link-expired',
] as const;
export type SampleScenario = (typeof SAMPLE_SCENARIOS)[number];

export function currentScenario(): SampleScenario {
  if (typeof window === 'undefined') return 'normal';
  const value = new URLSearchParams(window.location.search).get('sample');
  return SAMPLE_SCENARIOS.find((s) => s === value) ?? 'normal';
}

type Listener = (event: LiveEvent) => void;
const listeners = new Set<Listener>();

export function onLiveEvent(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitLiveEvent(event: LiveEvent): void {
  listeners.forEach((l) => l(event));
}
