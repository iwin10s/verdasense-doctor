import { cn } from '@/lib/cn';
import { radii, spacing, typography } from '@/styles/tokens';

describe('cn with design tokens', () => {
  it('keeps a type token next to a colour token', () => {
    expect(cn('text-body-sm text-secondary')).toBe('text-body-sm text-secondary');
    expect(cn('text-label-md text-on-primary')).toBe('text-label-md text-on-primary');
  });
  it.each(Object.keys(typography))('type token %s survives any colour', (t) => {
    const typeClass = `text-${t}`;
    expect(cn(typeClass, 'text-heading')).toBe(`${typeClass} text-heading`);
  });
  it('later type token wins over an earlier one', () => {
    expect(cn('text-body-sm', 'text-label-md')).toBe('text-label-md');
  });
  it('merges spacing and radius tokens', () => {
    expect(cn('p-page', 'p-md')).toBe('p-md');
    expect(cn('w-panel', 'w-full')).toBe('w-full');
    expect(cn('rounded-lg', 'rounded-sheet')).toBe('rounded-sheet');
    expect(cn('max-w-dialog lg:max-w-auth-card', 'max-w-content')).toBe(
      'lg:max-w-auth-card max-w-content',
    );
  });
  it('the token lists it registers are non-empty', () => {
    expect(Object.keys(spacing).length).toBeGreaterThan(0);
    expect(Object.keys(radii).length).toBeGreaterThan(0);
  });
});
