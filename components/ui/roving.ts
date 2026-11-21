/**
 * Roving focus for tablists and radio groups: maps a key to the index to move
 * to (wrapping), or null for other keys. Radios also accept Up/Down.
 */
export function rovingIndex(
  key: string,
  index: number,
  count: number,
  withVertical = false,
): number | null {
  const last = count - 1;
  const next = key === 'ArrowRight' || (withVertical && key === 'ArrowDown');
  const prev = key === 'ArrowLeft' || (withVertical && key === 'ArrowUp');
  if (next) return index === last ? 0 : index + 1;
  if (prev) return index === 0 ? last : index - 1;
  if (key === 'Home') return 0;
  if (key === 'End') return last;
  return null;
}
