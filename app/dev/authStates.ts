/**
 * The four auth states for dev samples. A plain module (not 'use client'),
 * so the server preview page can read the list; a constant imported from a
 * client module is only a client reference on the server.
 */
export const AUTH_STATES = ['sign-in', 'error', 'reset', 'link-sent'] as const;
export type AuthState = (typeof AUTH_STATES)[number];
