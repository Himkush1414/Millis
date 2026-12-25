/** Lets many people play the same level, and counts who gets through (docs/PLAYABILITY.md). */
import { playWithBot } from './bot-player';
import type { SKILLS } from './bots';
import { GAMES } from '../registry';

export interface Crowd {
  level: number;
  passed: number;
  /** What stopped the others, most common first. */
  reasons: [string, number][];
}

export function crowd(level: number, skill: keyof typeof SKILLS, people: number): Crowd {
  const tall = 'spread' in GAMES[level - 1]!.tall ? 300 : 0;
  const why = new Map<string, number>();
  let ok = 0;
  for (let i = 0; i < people; i++) {
    const r = playWithBot(level, 1000 + i * 17, i % 2 ? tall : 0, skill);
    if (r.cleared) ok++;
    else why.set(r.reason ?? 'never finished', (why.get(r.reason ?? 'never finished') ?? 0) + 1);
  }
  return { level, passed: ok / people, reasons: [...why].sort((a, b) => b[1] - a[1]) };
}
