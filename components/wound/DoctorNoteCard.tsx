'use client';

/**
 * DoctorNoteCard (mirrors the app's DoctorNoteCard; Stitch Notes tab): one
 * doctor's note on a check. Header: when it was written, "Dr. <name>", the
 * check it belongs to, optionally the check's area; an Edit action. Body: the
 * note, clamped to two lines with Show more / Show less when long. Footer:
 * "Edited by Dr. <name> · <date>" when edited. All values arrive formatted;
 * any missing value hides its part (architecture §2.6).
 */
import { History } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

import { WoundThumbnail } from '@/components/wound/WoundThumbnail';
import { cn } from '@/lib/cn';

/**
 * Notes longer than this may be clamped. In a browser, Show more appears only
 * when the clamped text really overflows; without layout (tests) the length
 * alone decides.
 */
export const NOTE_COLLAPSE_CHARS = 160;

export interface DoctorNoteCardProps {
  text: string;
  /** From formatDateTime, e.g. 7 Oct 2026, 11:30 AM (U+00A0 inside the parts). */
  notedAt?: string | null;
  /** "Dr. Aria" (formatDoctorName). */
  author?: string | null;
  /** The check's date: shown as "Check: 7 Oct 2026". */
  checkDate?: string | null;
  /** The check's area, formatted (formatArea). */
  area?: string | null;
  editedBy?: string | null;
  editedAt?: string | null;
  thumbnailSrc?: string | null;
  onEdit?: () => void;
}

export function DoctorNoteCard({
  text,
  notedAt,
  author,
  checkDate,
  area,
  editedBy,
  editedAt,
  thumbnailSrc,
  onEdit,
}: DoctorNoteCardProps) {
  const long = text.length > NOTE_COLLAPSE_CHARS;
  const [expanded, setExpanded] = useState(false);
  const body = useRef<HTMLParagraphElement>(null);
  const [overflows, setOverflows] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const el = body.current;
    if (!long || expanded || !el || el.clientHeight === 0) return;
    setOverflows(el.scrollHeight > el.clientHeight + 1);
  }, [long, expanded, text]);
  const showToggle = long && (expanded || overflows !== false);
  const edited = [editedBy, editedAt].filter(Boolean).join(' · ');
  const chip = 'rounded-sm bg-surface-subtle px-sm py-2xs text-label-sm text-secondary';
  return (
    <article className="flex gap-smd p-md">
      {thumbnailSrc !== undefined && (
        <WoundThumbnail
          size="sm"
          src={thumbnailSrc}
          alt={checkDate ? `Check photo, ${checkDate}` : 'Check photo'}
        />
      )}
      <div className="flex min-w-none flex-1 flex-col gap-xs">
        <div className="flex items-start justify-between gap-sm">
          <div className="flex flex-wrap items-center gap-x-sm gap-y-xs">
            {notedAt && <span className="text-label-md text-heading">{notedAt}</span>}
            {author && (
              <span className="text-body-sm text-secondary">
                {notedAt ? '· ' : ''}
                {author}
              </span>
            )}
            {checkDate && <span className={chip}>Check: {checkDate}</span>}
            {area && <span className={chip}>{area}</span>}
          </div>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={notedAt ? `Edit note from ${notedAt}` : 'Edit note'}
              className="shrink-0 rounded-md px-xs text-label-md text-primary hover:underline"
            >
              Edit
            </button>
          )}
        </div>
        <p
          ref={body}
          className={cn(
            'text-body-sm whitespace-pre-line text-body',
            long && !expanded && 'line-clamp-2',
          )}
        >
          {text}
        </p>
        {showToggle && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="self-start rounded-md text-label-md text-primary hover:underline"
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
        {edited && (
          <p className="flex items-center gap-xs text-label-sm text-secondary">
            <History aria-hidden className="size-icon-sm" />
            Edited{editedBy ? ` by ${edited}` : ` · ${edited}`}
          </p>
        )}
      </div>
    </article>
  );
}
