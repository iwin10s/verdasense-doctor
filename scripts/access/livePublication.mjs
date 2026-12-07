// The hosted project's supabase_realtime tables, from the owner's
// pg_publication_tables query on 7 Dec 2026. `supabase db dump` doesn't
// include publication membership, so the local stack mirrors this list
// (prepare.mjs) and the drift report compares it with migration 0004.
// Update it if the hosted publication changes.
export const LIVE_PUBLICATION = ['wounds', 'appointments', 'doctor_notes'];
export const LIVE_PUBLICATION_SOURCE = 'hosted pg_publication_tables query, 7 Dec 2026';
