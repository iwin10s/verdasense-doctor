'use client';

/**
 * Unsaved note guard (owner decision, 22 Nov 2026): when the composer holds
 * unsaved text, switching tab or wound site, editing another note, opening
 * the live "View", following a link or signing out first asks "Discard
 * unsaved note?" (Keep editing / Discard). Closing or reloading the browser
 * tab gets the browser's own beforeunload prompt. Live updates never ask:
 * they don't touch the composer. Browser Back/Forward can't be cancelled;
 * the composer's sessionStorage draft (lib/noteDrafts) brings the text back.
 */
import { useRouter } from 'next/navigation';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Button, Dialog } from '@/components';
import { detailCopy } from '@/features/patient-detail/copy';
import { setLeaveGuard } from '@/lib/leaveGuard';
import { clearDraft } from '@/lib/noteDrafts';

const copy = detailCopy.unsaved;

interface UnsavedNote {
  /** The composer reports whether it holds unsaved text, and for which check. */
  setDirty: (dirty: boolean, checkId: string | null) => void;
  /** Runs `action` now, or after the doctor chooses Discard. */
  confirm: (action: () => void) => void;
  /** True right after Discard for this check: its composer must not re-save the draft. */
  wasDiscarded: (checkId: string) => boolean;
}

const Context = createContext<UnsavedNote>({
  setDirty: () => {},
  confirm: (a) => a(),
  wasDiscarded: () => false,
});

export const useUnsavedNote = () => useContext(Context);

export function UnsavedNoteProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [dirty, setDirtyState] = useState(false);
  const draftCheck = useRef<string | null>(null);
  const discarded = useRef<string | null>(null);
  const setDirty = useCallback((value: boolean, checkId: string | null) => {
    if (value && checkId !== null) {
      draftCheck.current = checkId;
      if (discarded.current === checkId) discarded.current = null; // typing again
    }
    setDirtyState(value);
  }, []);
  const wasDiscarded = useCallback((checkId: string) => discarded.current === checkId, []);
  const [pending, setPending] = useState<(() => void) | null>(null);
  const dirtyRef = useRef(false);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const confirm = useCallback((action: () => void) => {
    if (dirtyRef.current) setPending(() => action);
    else action();
  }, []);

  // Closing or reloading the browser tab.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Links that leave this screen (sidebar, breadcrumbs): ask first.
  useEffect(() => {
    if (!dirty) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || link.target === '_blank') return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return; // beforeunload covers it
      if (url.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      setPending(() => () => router.push(`${url.pathname}${url.search}${url.hash}`));
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [dirty, router]);

  // Leaving through the shell (Sign out).
  useEffect(() => {
    if (!dirty) return;
    setLeaveGuard((proceed) => setPending(() => proceed));
    return () => setLeaveGuard(null);
  }, [dirty]);

  const discard = () => {
    const action = pending;
    // Discard also drops the saved draft (decision 37).
    if (draftCheck.current) clearDraft(draftCheck.current);
    discarded.current = draftCheck.current;
    draftCheck.current = null;
    dirtyRef.current = false;
    setDirtyState(false);
    setPending(null);
    action?.();
  };

  const value = useMemo(
    () => ({ setDirty, confirm, wasDiscarded }),
    [setDirty, confirm, wasDiscarded],
  );
  return (
    <Context.Provider value={value}>
      {children}
      <Dialog
        open={pending !== null}
        tone="destructive"
        title={copy.title}
        message={copy.message}
        onClose={() => setPending(null)}
        primaryAction={
          <Button variant="destructive" size="sm" onClick={discard}>
            {copy.discard}
          </Button>
        }
        secondaryAction={
          <Button variant="secondary" size="sm" onClick={() => setPending(null)}>
            {copy.keep}
          </Button>
        }
      />
    </Context.Provider>
  );
}
