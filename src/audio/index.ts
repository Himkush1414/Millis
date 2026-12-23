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

function sfxVolume(): number {
  const s = getSave().settings;
  return s.muted ? 0 : s.masterVolume * s.sfxVolume;
}

/** Every loop is made at −16 LUFS. This sets it under the effects; scripts/audio/measure.mjs uses the same number. */
function musicVolume(): number {
  const s = getSave().settings;
  return s.muted ? 0 : s.masterVolume * s.musicVolume * 0.85 * ducked;
}

/** Snaps a playback rate to the nearest semitone, so a bent sound stays in tune with the music. */
export const inTune = (rate: number) => 2 ** (Math.round(12 * Math.log2(rate)) / 12);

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

  preload(names: readonly SoundName[]) {
    backend.preload(names);
  },

  music(track: MusicTrack | null, layer = false) {
    lastTrack = track;
    lastLayer = layer;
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
