/**
 * Web audio backend on the Web Audio API: decoded buffers give near-zero latency,
 * unlimited polyphony and sample-accurate gapless music loops.
 */
import { Asset } from 'expo-asset';
import { SOUNDS, type SoundName } from './manifest';
import type { AudioBackend, MusicTrack } from './types';

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let musicGain: GainNode | null = null;
/** A sound that arrives later than this after it was asked for is worse than none. */
const LATE_S = 0.4;
const buffers = new Map<SoundName, AudioBuffer>();
const loading = new Map<SoundName, Promise<AudioBuffer | null>>();

function getCtx(): Ctx | null {
  if (ctx) return ctx;
  const W = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  const C = W.AudioContext ?? W.webkitAudioContext;
  if (!C) return null;
  ctx = new C({ latencyHint: 'interactive' });
  musicGain = ctx.createGain();
  musicGain.connect(ctx.destination);
  return ctx;
}

function load(name: SoundName): Promise<AudioBuffer | null> {
  const existing = loading.get(name);
  if (existing) return existing;
  const c = getCtx();
  if (!c) return Promise.resolve(null);
  const p = (async () => {
    try {
      const asset = Asset.fromModule(SOUNDS[name]);
      const res = await fetch(asset.uri);
      const data = await res.arrayBuffer();
      const b = await c.decodeAudioData(data);
      buffers.set(name, b);
      return b;
    } catch (e) {
      console.warn('Millis audio: could not load', name, e);
      return null;
    }
  })();
  loading.set(name, p);
  return p;
}

const MUSIC_FILES: Record<MusicTrack, SoundName> = {
  menu: 'music_menu',
  calm: 'music_calm',
  rising: 'music_rising',
  beast: 'music_beast',
  legendary: 'music_legendary',
};

let current: { track: MusicTrack; src: AudioBufferSourceNode; gain: GainNode; startedAt: number } | null = null;
let layer: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
let wantTrack: MusicTrack | null = null;
let wantLayer = false;
let musicVol = 0.5;

function stopNode(node: { src: AudioBufferSourceNode; gain: GainNode }, fade = 0.35) {
  const c = getCtx();
  if (!c) return;
  node.gain.gain.cancelScheduledValues(c.currentTime);
  node.gain.gain.setValueAtTime(node.gain.gain.value, c.currentTime);
  node.gain.gain.linearRampToValueAtTime(0, c.currentTime + fade);
  try {
    node.src.stop(c.currentTime + fade + 0.05);
  } catch {
    /* already stopped */
  }
}

async function applyMusic() {
  const c = getCtx();
  if (!c || !musicGain) return;
  if (c.state !== 'running') return; // retried on unlock()
  const track = wantTrack;
  if (current?.track !== track) {
    if (current) stopNode(current);
    if (layer) {
      stopNode(layer);
      layer = null;
    }
    current = null;
    if (track) {
      const b = await load(MUSIC_FILES[track]);
      if (!b || wantTrack !== track || current) return;
      const src = c.createBufferSource();
      src.buffer = b;
      src.loop = true;
      const gain = c.createGain();
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(musicVol, c.currentTime + 0.6);
      src.connect(gain).connect(musicGain);
      const startedAt = c.currentTime + 0.02;
      src.start(startedAt);
      current = { track, src, gain, startedAt };
    }
  }
  const needLayer = wantLayer && wantTrack === 'legendary';
  if (needLayer && !layer && current) {
    const b = await load('music_legendary_layer');
    if (!b || !current || layer) return;
    const src = c.createBufferSource();
    src.buffer = b;
    src.loop = true;
    const gain = c.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(musicVol * 0.8, c.currentTime + 0.8);
    src.connect(gain).connect(musicGain);
    // Start in phase with the main loop.
    const offset = (c.currentTime - current.startedAt) % b.duration;
    src.start(c.currentTime, Math.max(0, offset));
    layer = { src, gain };
  } else if (!needLayer && layer) {
    stopNode(layer);
    layer = null;
  }
}

export const backend: AudioBackend = {
  async init() {
    getCtx();
  },

  preload(names) {
    names.forEach((n) => void load(n));
  },

  play(name, volume, rate = 1) {
    const c = getCtx();
    if (volume <= 0 || !c) return;
    const start = (b: AudioBuffer) => {
      if (c.state !== 'running') return;
      const src = c.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = rate;
      const g = c.createGain();
      g.gain.value = volume;
      src.connect(g).connect(c.destination);
      src.start();
    };
    const ready = buffers.get(name);
    if (ready) return start(ready);
    // First time: play it once loaded, unless its moment has passed.
    const asked = c.currentTime;
    void load(name).then((b) => {
      if (b && c.currentTime - asked < LATE_S) start(b);
    });
  },

  setMusic(track, volume, withLayer) {
    wantTrack = track;
    wantLayer = withLayer;
    backend.setMusicVolume(volume);
    void applyMusic();
  },

  setMusicVolume(volume) {
    musicVol = volume;
    const c = getCtx();
    if (!c) return;
    if (current) current.gain.gain.setTargetAtTime(volume, c.currentTime, 0.08);
    if (layer) layer.gain.gain.setTargetAtTime(volume * 0.8, c.currentTime, 0.08);
  },

  unlock() {
    const c = getCtx();
    if (!c) return;
    if (c.state !== 'running') {
      void c.resume().then(() => applyMusic());
    }
  },

  setHidden(hidden) {
    // A context the player never unlocked stays suspended either way.
    if (!ctx || !current) return;
    void (hidden ? ctx.suspend() : ctx.resume());
  },
};
