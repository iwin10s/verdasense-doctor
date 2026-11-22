'use client';

/** MeetLinkCard (architecture §4): the Meet link, Join video call (new tab) and Copy. */
import { Copy, Video } from 'lucide-react';

import { Button, StatusChip, useToast } from '@/components';
import { appointmentsCopy } from '@/features/appointments/copy';

const copy = appointmentsCopy.meet;

export function MeetLinkCard({ link }: { link: string }) {
  const toast = useToast();
  return (
    <section
      aria-label={copy.title}
      className="flex flex-col gap-sm rounded-lg border border-border bg-surface-subtle p-md"
    >
      <div className="flex items-center justify-between gap-sm">
        <span className="flex items-center gap-xs text-label-md text-heading">
          <Video aria-hidden className="size-icon-sm text-primary" />
          {copy.title}
        </span>
        <StatusChip tone="primary" icon={Video} label={copy.provider} />
      </div>
      <p className="truncate text-body-sm text-secondary">{link}</p>
      <div className="flex items-center gap-xs">
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-touch flex-1 items-center justify-center gap-sm rounded-lg bg-primary px-md text-button text-on-primary hover:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Video aria-hidden className="size-icon-sm" />
          {copy.join}
        </a>
        <Button
          variant="secondary"
          size="sm"
          icon={Copy}
          aria-label={copy.copy}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              toast({ tone: 'success', message: copy.copied });
            } catch {
              // Clipboard blocked: the link is still shown above to copy by hand.
            }
          }}
        >
          <span className="sr-only">{copy.copy}</span>
        </Button>
      </div>
    </section>
  );
}
