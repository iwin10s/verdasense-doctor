import { render, screen } from '@testing-library/react';

import { Card } from '@/components/ui/Card';

describe('Card', () => {
  it.each([
    ['md', 'p-md'],
    ['lg', 'p-page'],
    ['none', 'p-none'],
  ] as const)('padding %s', (padding, cls) => {
    render(<Card padding={padding}>Body</Card>);
    expect(screen.getByText('Body')).toHaveClass(cls, 'rounded-lg', 'border-border');
  });
});
