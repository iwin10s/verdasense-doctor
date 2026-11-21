/**
 * The Clock (architecture §2.2): dates come from an injected `now()`, never
 * from `new Date()` in components. Sample data uses its store's `now`; tests
 * pin it; the Supabase build uses the system clock.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };
