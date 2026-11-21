/**
 * Unsaved note drafts in sessionStorage, one per check (plan §3 decision 37).
 * They survive browser Back/Forward and reloads within the tab, and are
 * cleared on save, on Discard and on sign-out. Storage can be missing or
 * throw (private mode, blocked site data): every call is a no-op then.
 */
const PREFIX = 'verdasense.noteDraft:';

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readDraft(checkId: string): string | null {
  try {
    return storage()?.getItem(PREFIX + checkId) ?? null;
  } catch {
    return null;
  }
}

export function writeDraft(checkId: string, text: string): void {
  try {
    storage()?.setItem(PREFIX + checkId, text);
  } catch {
    // Quota or blocked storage: the Dialog and beforeunload still protect the text.
  }
}

export function clearDraft(checkId: string): void {
  try {
    storage()?.removeItem(PREFIX + checkId);
  } catch {
    // ignore
  }
}

/** Sign-out: no draft outlives the doctor's session. */
export function clearAllDrafts(): void {
  const s = storage();
  if (!s) return;
  try {
    for (let i = s.length - 1; i >= 0; i -= 1) {
      const key = s.key(i);
      if (key?.startsWith(PREFIX)) s.removeItem(key);
    }
  } catch {
    // ignore
  }
}

/** Debounce for writing while typing. */
export const DRAFT_SAVE_MS = 400;
