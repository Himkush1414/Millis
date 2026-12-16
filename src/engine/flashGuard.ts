/**
 * Global flash limiter (WCAG 2.3.1: no more than 3 flashes in any one second).
 * Every full-screen or large-area flash must ask permission here first.
 */
import { now } from './timing';

const WINDOW_MS = 1000;
const MAX_FLASHES = 3;
let stamps: number[] = [];

export function requestFlash(at: number = now()): boolean {
  stamps = stamps.filter((t) => at - t < WINDOW_MS);
  if (stamps.length >= MAX_FLASHES) return false;
  stamps.push(at);
  return true;
}

export function resetFlashGuard(): void {
  stamps = [];
}
