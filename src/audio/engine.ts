/**
 * Native audio backend (Android / iOS) on expo-audio.
 * Sound effects use small round-robin pools of preloaded players so that rapid repeats
 * overlap instead of cutting each other off. Music uses two looping players
 * (main + legendary layer) with short volume fades.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { SOUNDS, type SoundName } from './manifest';
import type { AudioBackend, MusicTrack } from './types';

const POOL_SIZE: Partial<Record<SoundName, number>> = { ui_tap: 3, countdown_tick: 2, breather_tick: 2 };
const DEFAULT_POOL = 2;
/**
 * Native players hold real decoder resources. A full run visits up to 50 games with about
 * six players each, so pools are evicted least-recently-used beyond this many players.
 */
const MAX_PLAYERS = 40;

interface Pool { players: AudioPlayer[]; next: number; rates: number[] }
const pools = new Map<SoundName, Pool>(); // insertion order = least recently used first
let playerCount = 0;

function evictIfNeeded(keep: SoundName) {
  for (const [name, pool] of pools) {
    if (playerCount <= MAX_PLAYERS) return;
    if (name === keep || name.startsWith('ui_') || pool.players.some((p) => p.playing)) continue;
    for (const p of pool.players) {
      try {
        p.remove();
      } catch {
        /* already released */
      }
    }
    playerCount -= pool.players.length;
    pools.delete(name);
  }
}

function poolFor(name: SoundName): Pool {
  let pool = pools.get(name);
  if (pool) {
    pools.delete(name); // move to the most recently used end
    pools.set(name, pool);
    return pool;
  }
  const size = name.startsWith('voice_') ? 1 : POOL_SIZE[name] ?? DEFAULT_POOL;
  const players = Array.from({ length: size }, () => createAudioPlayer(SOUNDS[name], { updateInterval: 1000 }));
  pool = { players, next: 0, rates: players.map(() => 1) };
  pools.set(name, pool);
  playerCount += size;
  evictIfNeeded(name);
  return pool;
}

const MUSIC_FILES: Record<MusicTrack, SoundName> = {
  menu: 'music_menu',
  calm: 'music_calm',
  rising: 'music_rising',
  beast: 'music_beast',
  legendary: 'music_legendary',
};

let mainPlayer: AudioPlayer | null = null;
let layerPlayer: AudioPlayer | null = null;
let currentTrack: MusicTrack | null = null;
let layerOn = false;
let musicVolume = 0.5;
let fadeTimer: ReturnType<typeof setInterval> | null = null;

function fadeTo(player: AudioPlayer, target: number, ms: number, done?: () => void) {
  const steps = Math.max(1, Math.round(ms / 40));
  const start = player.volume;
  let i = 0;
  const t = setInterval(() => {
    i++;
    try {
      player.volume = start + ((target - start) * i) / steps;
    } catch {
      clearInterval(t);
      return;
    }
    if (i >= steps) {
      clearInterval(t);
      done?.();
    }
  }, 40);
  return t;
}

export const backend: AudioBackend = {
  async init() {
    try {
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });
    } catch (e) {
      console.warn('Millis audio: setAudioModeAsync failed', e);
    }
  },

  preload(names) {
    names.forEach((n) => poolFor(n));
  },

  play(name, volume, rate) {
    if (volume <= 0) return;
    try {
      const pool = poolFor(name);
      const i = pool.next % pool.players.length;
      const p = pool.players[i] as AudioPlayer;
      pool.next++;
      p.volume = volume;
      // Pooled players keep their last rate, so reset it when this play wants another one.
      const want = rate && rate > 0 ? rate : 1;
      if (pool.rates[i] !== want) {
        p.setPlaybackRate(want);
        pool.rates[i] = want;
      }
      if (p.currentTime > 0 || p.playing) void p.seekTo(0);
      p.play();
    } catch (e) {
      console.warn('Millis audio: play failed', name, e);
    }
  },

  setMusic(track, volume, layer) {
    musicVolume = volume;
    const sameTrack = track === currentTrack;
    if (sameTrack && layer === layerOn) {
      backend.setMusicVolume(volume);
      return;
    }
    if (fadeTimer) clearInterval(fadeTimer);

    if (!sameTrack) {
      const old = mainPlayer;
      const oldLayer = layerPlayer;
      if (old) fadeTo(old, 0, 350, () => { old.pause(); old.remove(); });
      if (oldLayer) fadeTo(oldLayer, 0, 350, () => { oldLayer.pause(); oldLayer.remove(); });
      mainPlayer = null;
      layerPlayer = null;
      currentTrack = track;
      if (track) {
        const p = createAudioPlayer(SOUNDS[MUSIC_FILES[track]], { updateInterval: 1000 });
        p.loop = true;
        p.volume = 0;
        p.play();
        mainPlayer = p;
        fadeTimer = fadeTo(p, volume, 600);
      }
    }
    layerOn = layer && track === 'legendary';
    if (layerOn && !layerPlayer && mainPlayer) {
      const l = createAudioPlayer(SOUNDS.music_legendary_layer, { updateInterval: 1000 });
      l.loop = true;
      l.volume = 0;
      // Align the layer with the main loop's position.
      void l.seekTo(mainPlayer.currentTime % Math.max(0.01, mainPlayer.duration || 1));
      l.play();
      layerPlayer = l;
      fadeTo(l, volume * 0.8, 800);
    } else if (!layerOn && layerPlayer) {
      const l = layerPlayer;
      layerPlayer = null;
      fadeTo(l, 0, 400, () => { l.pause(); l.remove(); });
    }
  },

  setMusicVolume(volume) {
    musicVolume = volume;
    if (mainPlayer) mainPlayer.volume = musicVolume;
    if (layerPlayer) layerPlayer.volume = musicVolume * 0.8;
  },

  unlock() {
    /* native audio needs no gesture */
  },
};
