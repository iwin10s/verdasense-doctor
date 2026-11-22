'use client';

/**
 * Dev-only sample tools (architecture §2.2): "Fire live event" and links to
 * each sample state (normal, empty, error, loading). Rendered only when
 * DATA_SOURCE=sample, which a production build refuses. `?tools=0` hides
 * them; `?fire=1` fires one live check and `?fire=appointment` one live
 * appointment change after load (fidelity screenshots).
 */
import { FlaskConical, Zap } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Button } from '@/components';

const STATES = ['normal', 'empty', 'error', 'loading', 'calendar-error'] as const;

export function SampleTools() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const params = useSearchParams();
  const fire = async () => {
    const { fireSampleCheck } = await import('@/data/sample/repositories');
    fireSampleCheck();
  };
  const fireAppointment = async () => {
    const { fireSampleAppointment } = await import('@/data/sample/repositories');
    fireSampleAppointment();
  };
  const fireOnLoad = params.get('fire');
  useEffect(() => {
    if (fireOnLoad !== '1' && fireOnLoad !== 'appointment') return;
    const timer = setTimeout(
      () => void (fireOnLoad === 'appointment' ? fireAppointment() : fire()),
      1500,
    );
    return () => clearTimeout(timer);
  }, [fireOnLoad]);
  if (params.get('tools') === '0') return null;
  return (
    <div className="fixed bottom-md left-md z-40 flex flex-col items-start gap-sm">
      {open && (
        <div
          role="group"
          aria-label="Sample data"
          className="flex flex-col gap-sm rounded-lg border border-border bg-surface p-smd"
        >
          <p className="text-label-sm text-secondary uppercase">Sample data (dev only)</p>
          <Button size="sm" icon={Zap} onClick={() => void fire()}>
            Fire live event
          </Button>
          <Button size="sm" variant="secondary" icon={Zap} onClick={() => void fireAppointment()}>
            Fire appointment change
          </Button>
          <div className="flex flex-wrap gap-xs">
            {STATES.map((s) => (
              <a
                key={s}
                href={s === 'normal' ? pathname : `${pathname}?sample=${s}`}
                className="rounded-md px-sm py-xs text-label-md text-primary hover:bg-surface-subtle"
              >
                {s}
              </a>
            ))}
          </div>
        </div>
      )}
      <Button
        size="sm"
        variant="secondary"
        icon={FlaskConical}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        Sample data
      </Button>
    </div>
  );
}
