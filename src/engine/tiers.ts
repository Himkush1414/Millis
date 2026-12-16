/** Tier identities: pacing and theme per level band. See docs/DIFFICULTY.md §4. */
export type TierId = 'warmup' | 'rising' | 'beast' | 'legendary' | 'beyond';

export interface TierInfo {
  id: TierId;
  name: string;
  tagline: string;
  firstLevel: number;
  lastLevel: number;
  /** Whether a 10-second breather screen follows each level in this tier. */
  breather: boolean;
}

export const TIERS: readonly TierInfo[] = [
  { id: 'warmup', name: 'Warm-up', tagline: 'Find your rhythm.', firstLevel: 1, lastLevel: 7, breather: true },
  { id: 'rising', name: 'Rising', tagline: 'Now it gets real.', firstLevel: 8, lastLevel: 14, breather: true },
  { id: 'beast', name: 'Beast Mode', tagline: 'No breaks. No mercy.', firstLevel: 15, lastLevel: 19, breather: false },
  { id: 'legendary', name: 'Legendary', tagline: 'Few have stood here.', firstLevel: 20, lastLevel: 30, breather: false },
  { id: 'beyond', name: 'Beyond Human', tagline: 'Past the limit.', firstLevel: 31, lastLevel: 50, breather: false },
];

export function tierFor(level: number): TierInfo {
  const found = TIERS.find((t) => level >= t.firstLevel && level <= t.lastLevel);
  return found ?? (level < 1 ? (TIERS[0] as TierInfo) : (TIERS[TIERS.length - 1] as TierInfo));
}

/** True when entering `level` starts a new tier (used for the tier stingers). */
export function isTierEntry(level: number): boolean {
  return tierFor(level).firstLevel === level && level > 1;
}

/** The breather (10 s, character, preview, Ready) is shown after clearing levels 1–14. */
export const BREATHER_SECONDS = 10;
export function hasBreatherAfter(level: number): boolean {
  return tierFor(level).breather && level < 15;
}

export type MilestoneKind = 'none' | 'minor' | 'major' | 'beyond-human' | 'ultimate';

/** How big the character appearance is after clearing `level`. */
export function milestoneAfter(level: number): MilestoneKind {
  if (level === 50) return 'ultimate';
  if (level === 30) return 'beyond-human';
  if (level === 10 || level === 14 || level === 19 || level === 25 || level === 40) return 'major';
  if (level % 5 === 0) return 'minor';
  return 'none';
}
