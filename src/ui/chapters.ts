/** How the level map lays out the journey. Plain numbers, so it can be tested without a screen. */
import { CHECKPOINT_STEP } from '@/engine/progress';
import { TIERS, type TierInfo } from '@/engine/tiers';

export const ROW = 76;
export const HEAD = 84;
export const GAP = 14;
export const PAD = 12;

/** A chapter's levels, five to a row, checkpoints first. `null` keeps a place empty. */
export function rowsOf(tier: TierInfo): (number | null)[][] {
  const rows: (number | null)[][] = [];
  for (let start = Math.floor(tier.firstLevel / CHECKPOINT_STEP) * CHECKPOINT_STEP; start <= tier.lastLevel; start += CHECKPOINT_STEP) {
    rows.push(Array.from({ length: CHECKPOINT_STEP }, (_, i) => (start + i >= tier.firstLevel && start + i <= tier.lastLevel ? start + i : null)));
  }
  return rows;
}

export const CHAPTERS = TIERS.map((tier) => ({ tier, rows: rowsOf(tier) }));
export const heightOf = (rows: number) => HEAD + rows * ROW + PAD;

/** How far down the list a level's row sits. */
export function offsetOf(level: number): number {
  let y = 0;
  for (const { rows } of CHAPTERS) {
    const row = rows.findIndex((r) => r.includes(level));
    if (row >= 0) return y + HEAD + row * ROW;
    y += heightOf(rows.length) + GAP;
  }
  return 0;
}
