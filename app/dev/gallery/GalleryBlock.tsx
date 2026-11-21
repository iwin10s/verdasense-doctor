import type { ReactNode } from 'react';

/** One gallery entry: a component name and all its states. */
export function GalleryBlock({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section
      aria-label={name}
      className="flex flex-col gap-md rounded-lg border border-border bg-surface p-page"
    >
      <h3 className="text-title-md text-heading">{name}</h3>
      <div className="flex flex-wrap items-start gap-md">{children}</div>
    </section>
  );
}

export function GalleryGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-md">
      <h2 className="text-headline-md text-heading">{title}</h2>
      {children}
    </section>
  );
}
