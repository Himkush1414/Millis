import type { BurstKind } from './Fx';
import type { ComponentType } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import type { SoundName } from '@/audio';
import type { HapticEvent } from '@/audio/haptics';
import type { Difficulty } from '@/engine/difficulty';
import type { Rng } from '@/engine/rng';
import type { TierId } from '@/engine/tiers';
import type { TallFit } from '@/stage/layout';
import type { TierTheme } from '@/theme/tokens';

/** Logical stage size. Every game draws in these units; the stage scales to the screen. */
export const STAGE_W = 900;
export const STAGE_H = 1400;

/**
 * A timeout only fires this long after a deadline, so a touch already in flight is
 * judged by its own timestamp rather than lost to a frame race.
 */
export const EXPIRY_GRACE_MS = 40;

/**
 * Nobody can see a sign, understand it and touch the glass in less than this. A touch that comes
 * sooner after a "do not touch" sign was meant for whatever was there before, so it is not judged.
 */
export const TOO_SOON_MS = 220;

export type InputKind = 'tap' | 'hold' | 'drag' | 'swipe' | 'multi-touch' | 'audio';

export type Category =
  | 'tap' | 'track' | 'timing' | 'memory' | 'go-no-go' | 'choice' | 'rhythm' | 'audio'
  | 'multi-touch' | 'dodge' | 'estimate' | 'peripheral' | 'fake-out' | 'search' | 'finale';

export interface Point {
  x: number;
  y: number;
}

export interface Pointer extends Point {
  /** Stable id while the finger / mouse button is down. */
  id: number;
  /** Game time (ms) of the event. */
  t: number;
}

export interface GameApi {
  readonly id: string;
  readonly level: number;
  readonly tier: TierId;
  readonly theme: TierTheme;
  readonly d: Difficulty;
  readonly rng: Rng;
  readonly target: number;
  /** Game time when the first event should happen (longer right after a revive). */
  readonly firstEventAt: number;
  /** Stage units free below 1400 on a tall screen, for games that spread. Zero elsewhere. */
  readonly extra: number;
  readonly reduceMotion: boolean;
  readonly reduceFlashing: boolean;
  readonly visualSoundCues: boolean;
  /** Reaction window in ms for this level (defaults to the game's rtBase). */
  window(rtBase?: number): number;
  /** A randomised gap around `base` ms, scaled by the level's pace. */
  gap(base: number): number;
  /** Counts one good hit. `close` marks an escape by a whisker in games without a reaction time. */
  success(rt?: number, at?: Point, close?: boolean): void;
  /** Counts one good hit in a timing game: `err` ms off the mark, `tol` ms allowed. */
  onTime(err: number, tol: number, at?: Point): void;
  /** Ends the run with a clear, player-facing reason. */
  fail(reason: string, at?: Point, lateByMs?: number): void;
  /** Plays this game's sound: 'cue' | 'ok' or an extra like 'snap'. */
  sfx(kind: string, gain?: number, rate?: number): void;
  play(name: SoundName, gain?: number): void;
  haptic(e: HapticEvent): void;
  /** Current game time (ms since the game mounted, excluding pauses). */
  now(): number;
  /** False once the level is cleared or failed. */
  isActive(): boolean;
  progress(): number;
  /** Shows a short label in the HUD-free area (e.g. "GO!", "WAIT"). */
  callout(text: string, tone?: 'good' | 'bad' | 'info'): void;
}

export interface GameProps {
  api: GameApi;
}

export interface GameDef {
  id: string;
  level: number;
  title: string;
  /** What to do, in a word or two. Shown big for the moment before the first event. */
  verb: string;
  rule: string;
  /** One or two sentences shown on the intro card. */
  hint: string;
  category: Category;
  inputs: InputKind[];
  /** Skilled-human reaction time for this mechanic (ms). */
  rtBase: number;
  /** Scale the level target when the game's unit is long. */
  targetScale?: number;
  /** The game relies on sound (shows a prompt when muted). */
  needsSound?: boolean;
  /** Extra sounds to preload besides cue/ok/miss. */
  extraSounds?: SoundName[];
  /** Signature color of the game (blended with the tier theme). */
  accent: string;
  /** How the game uses a screen taller than the stage. */
  tall: TallFit;
  /** What flies out of a hit in this game's world. */
  burst: BurstKind;
  Component: ComponentType<GameProps>;
}

export interface GameRuntime {
  api: GameApi;
  clock: SharedValue<number>;
  addTicker(fn: (t: number, dt: number) => void): () => void;
  addPointer(h: PointerHandlers): () => void;
}

export interface PointerHandlers {
  down?: (p: Pointer) => void;
  move?: (p: Pointer) => void;
  up?: (p: Pointer) => void;
}
