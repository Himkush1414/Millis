/**
 * The audio façade every screen and game uses. It applies the player's volume settings
 * (master × channel, mute) and forwards to the platform backend.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { getSave, useSave } from '@/store/store';
import { backend } from './engine';
import type { SoundName } from './manifest';
import type { MusicTrack } from './types';

export type { SoundName } from './manifest';
export type { MusicTrack } from './types';

let initialized = false;
let lastTrack: MusicTrack | null = null;
let lastLayer = false;
let ducked = 1;

/** Any loop tires in the end. After two passes the music sinks, and the next level lifts it again. */
const TWO_PASSES_MS = 64_000;
const SUNK = 0.45;
let rest = 1;
let restTimer: ReturnType<typeof setTimeout> | undefined;
let glideTimer: ReturnType<typeof setInterval> | undefined;

function glide(to: number, ms: number) {
  clearInterval(glideTimer);
  const from = rest;
  if (from === to) return;
  const steps = Math.round(ms / 100);
  let i = 0;
  glideTimer = setInterval(() => {
    i++;
    rest = from + ((to - from) * i) / steps;
    if (i >= steps) clearInterval(glideTimer);
    backend.setMusicVolume(musicVolume());
  }, 100);
}

function sfxVolume(): number {
  const s = getSave().settings;
  return s.muted ? 0 : s.masterVolume * s.sfxVolume;
}

/** Every loop is made at −16 LUFS. This sets it under the effects; scripts/audio/measure.mjs uses the same number. */
function musicVolume(): number {
  const s = getSave().settings;
  return s.muted ? 0 : s.masterVolume * s.musicVolume * 0.85 * ducked * rest;
}

/** Snaps a playback rate to the nearest semitone, so a bent sound stays in tune with the music. */
export const inTune = (rate: number) => 2 ** (Math.round(12 * Math.log2(rate)) / 12);

/**
 * The same hit in three shades: a few cents of pitch and a little less force, as no hand strikes
 * twice alike. Three recordings of all fifty hits would cost 2 MB.
 */
export const SHADES = [{ rate: 1, gain: 1 }, { rate: 0.991, gain: 0.9 }, { rate: 1.009, gain: 0.95 }] as const;
let shade = 0;
/** Never the one that was just heard. */
export function nextShade(random = Math.random()) {
  shade = (shade + (random < 0.5 ? 1 : 2)) % SHADES.length;
  return SHADES[shade] as (typeof SHADES)[number];
}

export const Audio = {
  async init() {
    if (initialized) return;
    initialized = true;
    await backend.init();
    AppState.addEventListener('change', (s) => backend.setHidden(s !== 'active'));
    backend.preload(['ui_tap', 'ui_back', 'ui_toggle', 'ui_open', 'ui_close', 'countdown_tick', 'countdown_go', 'splash_logo']);
  },

  play(name: SoundName, gain = 1, rate?: number) {
    backend.play(name, Math.min(1, sfxVolume() * gain), rate);
  },

  /** A sound you will hear hundreds of times. */
  hit(name: SoundName, gain = 1) {
    const v = nextShade();
    Audio.play(name, gain * v.gain, v.rate);
  },

  preload(names: readonly SoundName[]) {
    backend.preload(names);
  },

  music(track: MusicTrack | null, layer = false) {
    lastTrack = track;
    lastLayer = layer;
    clearTimeout(restTimer);
    glide(1, 800);
    if (track) restTimer = setTimeout(() => glide(SUNK, 6000), TWO_PASSES_MS);
    backend.setMusic(track, musicVolume(), layer);
  },

  /** Temporarily lowers music (e.g. during cinematics). 1 = normal. */
  duck(amount: number) {
    ducked = amount;
    backend.setMusicVolume(musicVolume());
  },

  /** Re-apply volumes after a settings change. */
  refresh() {
    backend.setMusic(lastTrack, musicVolume(), lastLayer);
  },

  /** Web: call from the first user gesture. */
  unlock() {
    backend.unlock();
  },

  isMuted(): boolean {
    const s = getSave().settings;
    return s.muted || s.masterVolume * s.sfxVolume < 0.05;
  },
};

/** Hook: re-applies music volume whenever settings change. Mount once at the root. */
export function useAudioSettingsSync() {
  const settings = useSave((s) => s.settings);
  useEffect(() => {
    if (initialized) backend.setMusicVolume(musicVolume());
  }, [settings]);
}
