/**
 * All 50 games, one per level. Each game lives in its own file under ./levels and
 * registers itself by being listed here (the order is the level order).
 */
import type { GameDef } from './kit/types';
import g01 from './levels/01-first-spark';
import g02 from './levels/02-mole-mash';
import g03 from './levels/03-green-light';
import g04 from './levels/04-dot-trail';
import g05 from './levels/05-light-chain';
import g06 from './levels/06-zero-stop';
import g07 from './levels/07-pulse-sync';
import g08 from './levels/08-orbit';
import g09 from './levels/09-twin-taps';
import g10 from './levels/10-word-clash';
import g11 from './levels/11-lane-dodge';
import g12 from './levels/12-odd-one-out';
import g13 from './levels/13-sound-snap';
import g14 from './levels/14-mirror-tap';
import g15 from './levels/15-laser-gate';
import g16 from './levels/16-peripheral-ping';
import g17 from './levels/17-number-rush';
import g18 from './levels/18-ghost-tracking';
import g19 from './levels/19-lights-out';
import g20 from './levels/20-gravity-flip';
import g21 from './levels/21-echo-rhythm';
import g22 from './levels/22-wire-defuse';
import g23 from './levels/23-magnet-core';
import g24 from './levels/24-shape-shift';
import g25 from './levels/25-sand-tower';
import g26 from './levels/26-orb-catcher';
import g27 from './levels/27-arrow-clash';
import g28 from './levels/28-pattern-flash';
import g29 from './levels/29-gap-hop';
import g30 from './levels/30-zeniths-trial';
import g31 from './levels/31-dual-lanes';
import g32 from './levels/32-clock-stop';
import g33 from './levels/33-quick-count';
import g34 from './levels/34-blackout-arrival';
import g35 from './levels/35-hold-rings';
import g36 from './levels/36-swipe-storm';
import g37 from './levels/37-liar-lights';
import g38 from './levels/38-bounce-keeper';
import g39 from './levels/39-tunnel-weave';
import g40 from './levels/40-star-compass';
import g41 from './levels/41-code-burst';
import g42 from './levels/42-change-spot';
import g43 from './levels/43-meteor-shield';
import g44 from './levels/44-beat-lanes';
import g45 from './levels/45-split-focus';
import g46 from './levels/46-hot-swarm';
import g47 from './levels/47-reflex-duel';
import g48 from './levels/48-pitch-sort';
import g49 from './levels/49-task-switch';
import g50 from './levels/50-one-human-limit';

export const GAMES: readonly GameDef[] = [g01, g02, g03, g04, g05, g06, g07, g08, g09, g10, g11, g12, g13, g14, g15, g16, g17, g18, g19, g20, g21, g22, g23, g24, g25, g26, g27, g28, g29, g30, g31, g32, g33, g34, g35, g36, g37, g38, g39, g40, g41, g42, g43, g44, g45, g46, g47, g48, g49, g50].sort((a, b) => a.level - b.level);

const BY_LEVEL = new Map(GAMES.map((g) => [g.level, g]));

/** The game for a level (clamped to 1–50). Every level has exactly one game. */
export function gameForLevel(level: number): GameDef {
  const l = Math.max(1, Math.min(GAMES.length, Math.round(level) || 1));
  const g = BY_LEVEL.get(l);
  if (!g) throw new Error(`No game registered for level ${l}`);
  return g;
}

export function gameById(id: string): GameDef | undefined {
  return GAMES.find((g) => g.id === id);
}
