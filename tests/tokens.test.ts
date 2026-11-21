import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  aspect,
  colors,
  MIN_BODY_PX,
  MIN_CAPTION_PX,
  radii,
  spacing,
  typography,
} from '@/styles/tokens';

const css = readFileSync(path.resolve(import.meta.dirname, '../app/globals.css'), 'utf8');
const vars = new Map<string, string>();
for (const m of css.matchAll(/--([a-z0-9*-]+):\s*([^;]+);/g)) vars.set(m[1]!, m[2]!.trim());

describe('tokens: globals.css @theme matches styles/tokens.ts', () => {
  it.each(Object.entries(colors))('colour %s', (name, hex) => {
    expect(vars.get(`color-${name}`)?.toLowerCase()).toBe(hex.toLowerCase());
  });

  it.each(Object.entries(typography))('type style %s', (name, t) => {
    expect(vars.get(`text-${name}`)).toBe(`${t.size}px`);
    expect(vars.get(`text-${name}--line-height`)).toBe(`${t.lineHeight}px`);
    expect(vars.get(`text-${name}--font-weight`)).toBe(String(t.weight));
    expect(vars.get(`text-${name}--letter-spacing`)).toBe(t.tracking);
  });

  it.each(Object.entries(spacing))('spacing %s', (name, px) => {
    expect(vars.get(`spacing-${name}`)).toBe(`${px}px`);
  });

  it('spacing is named tokens only: no numeric base', () => {
    expect(vars.get('spacing-*')).toBe('initial');
    expect(vars.has('spacing')).toBe(false);
  });

  it.each(Object.entries(aspect))('aspect %s', (name, ratio) => {
    expect(vars.get(`aspect-${name}`)).toBe(ratio);
  });

  it.each(Object.entries(radii))('radius %s', (name, px) => {
    expect(vars.get(`radius-${name}`)).toBe(`${px}px`);
  });

  it('only token colours exist: Tailwind defaults are reset', () => {
    expect(vars.get('color-*')).toBe('initial');
    const declared = [...vars.keys()].filter((k) => k.startsWith('color-') && k !== 'color-*');
    expect(declared.sort()).toEqual(
      Object.keys(colors)
        .map((k) => `color-${k}`)
        .sort(),
    );
  });

  it('primary is the patient-app blue, never Stitch #004ac6 (decision 29)', () => {
    expect(colors.primary).toBe('#2563EB');
    expect(css.toLowerCase()).not.toContain('#004ac6');
  });

  it('no type style is under the caption minimum; body styles meet the body minimum', () => {
    for (const [name, t] of Object.entries(typography)) {
      expect(t.size, name).toBeGreaterThanOrEqual(MIN_CAPTION_PX);
      if (name.startsWith('body')) expect(t.size, name).toBeGreaterThanOrEqual(MIN_BODY_PX);
    }
  });
});
