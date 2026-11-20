import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins class names and resolves Tailwind conflicts (architecture §1). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
