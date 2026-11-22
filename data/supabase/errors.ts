/**
 * Supabase / PostgREST errors → DataError kinds (architecture §6). Only the
 * kind travels on; the raw message (which can hold row values) is dropped,
 * so nothing patient-related reaches the UI, logs or error reports.
 */
import { DataError } from '@/data/types';

interface SupabaseLikeError {
  code?: string;
  status?: number;
  name?: string;
  message?: string;
}

export function toDataError(error: unknown): DataError {
  if (error instanceof DataError) return error;
  const e = (error ?? {}) as SupabaseLikeError;
  if (e.code === 'PGRST116') return new DataError('NotFound');
  if (e.code === 'PGRST301' || e.status === 401) return new DataError('NotSignedIn');
  if (e.code === '42501' || e.status === 403) return new DataError('NotAllowed');
  if (e.name === 'TypeError' || e.name === 'AuthRetryableFetchError' || e.status === 0)
    return new DataError('Network');
  if (/fetch|network/i.test(e.message ?? '')) return new DataError('Network');
  return new DataError('Unexpected');
}

/** Unwraps `{ data, error }`, throwing a DataError on error. */
export async function rows<T>(query: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  let result: { data: T | null; error: unknown };
  try {
    result = await query;
  } catch (thrown) {
    throw toDataError(thrown);
  }
  if (result.error) throw toDataError(result.error);
  return result.data as T;
}
