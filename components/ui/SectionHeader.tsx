/**
 * SectionHeader (mirrors the app's SectionHeader): a section title with an
 * optional overline above it and optional trailing content (text or an
 * action) on the right.
 */
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface SectionHeaderProps {
  title: string;
  overline?: string;
  trailing?: ReactNode;
  as?: 'h2' | 'h3';
  className?: string;
}

export function SectionHeader({
  title,
  overline,
  trailing,
  as: Heading = 'h2',
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('flex items-end justify-between gap-md', className)}>
      <div className="min-w-none">
        {overline && <p className="text-label-sm text-secondary uppercase">{overline}</p>}
        <Heading className="text-title-md text-heading">{title}</Heading>
      </div>
      {trailing && <div className="shrink-0 text-body-sm text-secondary">{trailing}</div>}
    </div>
  );
}
