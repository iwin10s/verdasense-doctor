import { cn } from '@/lib/cn';
import { colors, radii, spacing, typography } from '@/styles/tokens';

// One block per token group registered with extendTailwindMerge.
describe('cn: font-size tokens', () => {
  it.each(Object.keys(typography))('text-%s survives next to a colour', (t) => {
    const size = `text-${t}`;
    expect(cn(size, 'text-heading')).toBe(`${size} text-heading`);
  });
  it('a later font size replaces an earlier one', () => {
    expect(cn('text-body-sm', 'text-label-md')).toBe('text-label-md');
  });
});

describe('cn: colour tokens', () => {
  it.each(Object.keys(colors))('text-%s replaces another text colour, keeps the font size', (c) => {
    const colour = `text-${c}`;
    expect(cn('text-body-sm text-heading', colour)).toBe(`text-body-sm ${colour}`);
  });
  it('background and border colours merge within their own group', () => {
    expect(cn('bg-surface', 'bg-primary')).toBe('bg-primary');
    expect(cn('border-border', 'border-primary')).toBe('border-primary');
    expect(cn('border border-border', 'border-primary')).toBe('border border-primary');
  });
});

describe('cn: spacing tokens', () => {
  it.each(Object.keys(spacing))('p-%s replaces p-md / is replaced by it', (s) => {
    const pad = `p-${s}`;
    expect(cn('p-md', pad)).toBe(pad);
  });
  it('widths, gaps and responsive variants', () => {
    expect(cn('w-panel', 'w-full')).toBe('w-full');
    expect(cn('gap-sm', 'gap-lg')).toBe('gap-lg');
    expect(cn('max-w-dialog lg:max-w-auth-card', 'max-w-content')).toBe(
      'lg:max-w-auth-card max-w-content',
    );
  });
});

describe('cn: radius tokens', () => {
  it.each(Object.keys(radii))('rounded-%s replaces rounded-md', (r) => {
    const round = `rounded-${r}`;
    expect(cn('rounded-md', round)).toBe(round);
  });
});
