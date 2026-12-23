/**
 * The rules for toasts, without any drawing: one at a time, first come first served, nothing
 * twice, never during play, and long enough to read.
 */
import type { IconName } from '@/ui/Icon';

export interface ToastItem {
  id: number;
  icon: IconName;
  text: string;
  color: string;
}

/** More than this at once is a list, not a notice. */
export const TOAST_LIMIT = 4;
/** Shorter than this and nobody has read it: it waits for the next quiet moment. */
export const TOAST_READ_MS = 900;

const BASE_MS = 2000;
const FREE_CHARS = 20;
const MS_PER_CHAR = 40;
const MAX_MS = 4000;

export function toastMs(text: string): number {
  return Math.min(MAX_MS, BASE_MS + Math.max(0, text.length - FREE_CHARS) * MS_PER_CHAR);
}

/** Adds a toast unless the same words are already waiting. A full queue drops the newcomer. */
export function pushToast(queue: readonly ToastItem[], item: ToastItem): readonly ToastItem[] {
  if (queue.length >= TOAST_LIMIT || queue.some((t) => t.text === item.text)) return queue;
  return [...queue, item];
}

export function dropToast(queue: readonly ToastItem[], id: number): readonly ToastItem[] {
  return queue.some((t) => t.id === id) ? queue.filter((t) => t.id !== id) : queue;
}

/** What happens to a toast that play cut short: seen long enough means gone, otherwise it returns. */
export function wasRead(shownMs: number): boolean {
  return shownMs >= TOAST_READ_MS;
}
