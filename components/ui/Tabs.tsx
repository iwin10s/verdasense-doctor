'use client';

/**
 * Tabs (mirrors the app's SegmentedControl): `underline` for the patient
 * detail (Checks / Progress / Notes) and `segmented` for Upcoming / Past.
 * A tablist with roving focus (arrow keys, Home/End). The selected tab is the
 * caller's (URL state); this only reports changes.
 */
import { type KeyboardEvent, useRef } from 'react';

import { rovingIndex } from '@/components/ui/roving';
import { cn } from '@/lib/cn';

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  label: string;
  items: readonly TabItem[];
  value: string;
  onChange: (id: string) => void;
  variant?: 'underline' | 'segmented';
}

export function Tabs({ label, items, value, onChange, variant = 'underline' }: TabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const target = rovingIndex(e.key, index, items.length);
    if (target === null) return;
    e.preventDefault();
    onChange(items[target]!.id);
    refs.current[target]?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        variant === 'underline'
          ? 'flex gap-lg border-b border-border'
          : 'inline-flex gap-xs rounded-lg bg-surface-subtle p-xs',
      )}
    >
      {items.map((item, i) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'text-label-md focus-visible:outline-2 focus-visible:outline-primary',
              variant === 'underline'
                ? cn(
                    '-mb-px border-b-2 pb-smd',
                    selected
                      ? 'border-primary text-primary'
                      : 'border-transparent text-secondary hover:text-heading',
                  )
                : cn(
                    'h-touch rounded-md px-page',
                    selected ? 'bg-primary text-on-primary' : 'text-secondary hover:text-heading',
                  ),
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
