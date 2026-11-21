'use client';

/**
 * ChipGroup (mirrors the app's SelectChip): single-select pills, e.g. wound
 * sites ("Left leg (5 checks)"). A radiogroup with roving focus: one Tab stop
 * (the checked chip); arrow keys, Home and End move and select. The selected
 * chip is tonal with a primary border and a dot, so selection isn't colour alone.
 */
import { type KeyboardEvent, useRef } from 'react';

import { rovingIndex } from '@/components/ui/roving';
import { cn } from '@/lib/cn';

export interface ChipOption {
  id: string;
  label: string;
}

export interface ChipGroupProps {
  label: string;
  options: readonly ChipOption[];
  value: string;
  onChange: (id: string) => void;
}

export function ChipGroup({ label, options, value, onChange }: ChipGroupProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const checkedIndex = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const target = rovingIndex(e.key, index, options.length, true);
    if (target === null) return;
    e.preventDefault();
    onChange(options[target]!.id);
    refs.current[target]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-sm">
      {options.map((o, i) => {
        const selected = o.id === value;
        return (
          <button
            key={o.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={i === checkedIndex ? 0 : -1}
            onClick={() => onChange(o.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'flex min-h-touch items-center gap-sm rounded-full border px-smd text-label-md focus-visible:outline-2 focus-visible:outline-primary',
              selected
                ? 'border-primary bg-surface-subtle text-primary'
                : 'border-border bg-surface text-secondary hover:bg-surface-subtle hover:text-body',
            )}
          >
            {selected && <span aria-hidden className="size-sm rounded-full bg-primary" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
