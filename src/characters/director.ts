/**
 * Chooses who speaks and what they say. Deterministic for a given seed, so the same
 * moment always gets the same line (nice for screenshots and tests).
 */
import { isCheckpoint, type CastId } from '@/engine/progress';
import { createRng, hashSeed } from '@/engine/rng';
import { tierFor, type TierId } from '@/engine/tiers';
import { DIALOGUE, fillLine, type Line, type Situation } from './dialogue';

/** Who is "on stage" for each tier and situation, in order of preference. */
const SPEAKERS: Record<TierId, CastId[]> = {
  warmup: ['tock', 'milli', 'bloop'],
  rising: ['milli', 'volta', 'tock', 'bloop'],
  beast: ['kaboom', 'volta', 'milli'],
  legendary: ['nyx', 'aurum', 'milli'],
  beyond: ['prism', 'aurum', 'nyx', 'milli'],
};

export interface Pick {
  speaker: CastId;
  line: Line;
  text: string;
}

export interface PickContext {
  level: number;
  unlocked: readonly CastId[];
  seed?: number;
  vars?: Record<string, string | number | undefined>;
  /** Force a specific speaker if they have a line for the situation. */
  prefer?: CastId;
}

export function pickLine(situation: Situation, ctx: PickContext): Pick {
  const rng = createRng(ctx.seed ?? hashSeed(situation, ctx.level));
  const tier = tierFor(ctx.level).id;
  // Milestone lines that say "checkpoint" only fit real checkpoints (5, 10, 15, …),
  // not milestones like 14 or 19.
  const fits = (l: Line) => situation !== 'milestone' || isCheckpoint(ctx.level) || !/checkpoint/i.test(l.text);
  const linesOf = (id: CastId) => (DIALOGUE[id][situation] ?? []).filter(fits);
  const has = (id: CastId) => ctx.unlocked.includes(id) && linesOf(id).length > 0;

  let pool: CastId[] = [];
  if (ctx.prefer && has(ctx.prefer)) pool = [ctx.prefer];
  else if (situation === 'fail' && has('glitch') && rng.chance(0.45)) pool = ['glitch'];
  else pool = SPEAKERS[tier].filter(has);
  if (pool.length === 0) pool = (['milli', 'tock'] as CastId[]).filter(has);
  if (pool.length === 0) pool = ['milli'];

  const speaker = rng.pick(pool);
  const own = linesOf(speaker);
  const lines = own.length ? own : DIALOGUE.milli.cheer ?? [];
  const line = lines.length ? rng.pick(lines) : { text: '…', expression: 'idle' as const };
  return { speaker, line, text: fillLine(line.text, { level: ctx.level, ...ctx.vars }) };
}
