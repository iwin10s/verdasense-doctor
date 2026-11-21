'use client';

/**
 * SearchField: a search input with a leading icon and a clear button. Calls
 * onSearch after the person stops typing (debounced, 300 ms by default) and at
 * once on clear, only when the trimmed value really changed. Clearing keeps
 * keyboard focus in the field. Keeps only the typed text; the search itself is
 * the caller's.
 */
import { Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/cn';

export interface SearchFieldProps {
  label: string;
  placeholder?: string;
  defaultValue?: string;
  onSearch: (value: string) => void;
  debounceMs?: number;
  className?: string;
}

export function SearchField({
  label,
  placeholder,
  defaultValue = '',
  onSearch,
  debounceMs = 300,
  className,
}: SearchFieldProps) {
  const [value, setValue] = useState(defaultValue);
  const input = useRef<HTMLInputElement>(null);
  // Emit only real changes (also safe under React's double-run effects in dev).
  const emitted = useRef(defaultValue.trim());
  const latest = useRef(onSearch);
  useEffect(() => {
    latest.current = onSearch;
  });

  // Stable: reads only refs.
  const emit = useCallback((next: string) => {
    if (next === emitted.current) return;
    emitted.current = next;
    latest.current(next);
  }, []);

  useEffect(() => {
    const next = value.trim();
    if (next === emitted.current) return;
    const timer = setTimeout(() => emit(next), debounceMs);
    return () => clearTimeout(timer);
  }, [value, debounceMs, emit]);

  return (
    <div className={cn('relative w-panel max-w-full', className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-smd size-icon-md -translate-y-1/2 text-secondary"
      />
      <input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-touch w-full rounded-lg border border-border-input bg-surface pr-touch pl-touch text-body-sm text-body placeholder:text-disabled focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setValue('');
            input.current?.focus(); // the button disappears; keep keyboard focus in the field
            emit('');
          }}
          className="absolute top-1/2 right-xs flex size-touch -translate-y-1/2 items-center justify-center rounded-md text-secondary hover:text-heading"
        >
          <X aria-hidden className="size-icon-sm" />
        </button>
      )}
    </div>
  );
}
