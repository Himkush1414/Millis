/** The Millis cast. Original characters; see docs/DECISIONS.md → "Characters". */
import type { CastId } from '@/engine/progress';

export type Expression = 'idle' | 'cheer' | 'wow' | 'hype' | 'sad' | 'determined';

export interface CastMember {
  id: CastId;
  name: string;
  title: string;
  bio: string;
  /** How the player unlocks them (shown on locked cards). */
  unlockHint: string;
  colors: { a: string; b: string; c: string; glow: string };
  role: 'hero' | 'mentor' | 'friend' | 'hype' | 'mythic' | 'trickster' | 'guardian';
}

export const CAST: Record<CastId, CastMember> = {
  milli: {
    id: 'milli', name: 'Milli', title: 'The Spark', role: 'hero',
    bio: 'A tiny spark spirit born the instant a reflex fires. Lives exactly one millisecond at a time and loves every single one.',
    unlockHint: 'Always with you.',
    colors: { a: '#E9FFFF', b: '#5EF2FF', c: '#2B8CFF', glow: '#5EF2FF' },
  },
  tock: {
    id: 'tock', name: 'Professor Tock', title: 'The Mentor', role: 'mentor',
    bio: 'A clockwork owl who has timed every blink since the first sunrise. Patient, precise, secretly very proud of you.',
    unlockHint: 'Always with you.',
    colors: { a: '#7FE7D9', b: '#2A8C8F', c: '#123B4A', glow: '#2EE6D0' },
  },
  bloop: {
    id: 'bloop', name: 'Bloop', title: 'The Jelly Friend', role: 'friend',
    bio: 'A shy jelly blob who wobbles when nervous, which is always. Cheers the loudest, then hides.',
    unlockHint: 'Reach level 3.',
    colors: { a: '#D9FFF2', b: '#7DF2C8', c: '#FF8FC8', glow: '#7DF2C8' },
  },
  volta: {
    id: 'volta', name: 'Volta', title: 'The Hype Voltage', role: 'hype',
    bio: 'A lightning-haired DJ who drops a beat every time you hit a target. Has never once used an indoor voice.',
    unlockHint: 'Reach level 8.',
    colors: { a: '#FFF27A', b: '#B26BFF', c: '#4B1E9E', glow: '#C98BFF' },
  },
  glitch: {
    id: 'glitch', name: 'Glitch', title: 'The Little Error', role: 'trickster',
    bio: 'A pixel gremlin made of every mistake ever made. Turns out mistakes are pretty good teachers.',
    unlockHint: 'Make your first mistake. Everyone does.',
    colors: { a: '#FF6BD6', b: '#6BF0FF', c: '#1C1F3A', glow: '#FF6BD6' },
  },
  kaboom: {
    id: 'kaboom', name: 'Kaboom', title: 'The Beast Igniter', role: 'hype',
    bio: 'A walking countdown with a very short fuse and a very big heart. Lives for Beast Mode.',
    unlockHint: 'Reach level 15 — Beast Mode.',
    colors: { a: '#FF8A5C', b: '#C2182B', c: '#2A0509', glow: '#FF3B3B' },
  },
  nyx: {
    id: 'nyx', name: 'Nyx', title: 'The Moon Moth', role: 'mythic',
    bio: 'Drawn to the brightest reflexes like a moth to light. Speaks softly; sees everything.',
    unlockHint: 'Reach level 20 — Legendary.',
    colors: { a: '#E7D9FF', b: '#8C6BFF', c: '#2A1760', glow: '#A66BFF' },
  },
  aurum: {
    id: 'aurum', name: 'Aurum', title: 'The Golden Wing', role: 'mythic',
    bio: 'A phoenix of pure gold that rises only for those who refuse to quit. Speaks in fanfares.',
    unlockHint: 'Reach level 25.',
    colors: { a: '#FFF3C4', b: '#FFC857', c: '#B8740F', glow: '#FFD45E' },
  },
  prism: {
    id: 'prism', name: 'Prism', title: 'The All-Seeing Facet', role: 'mythic',
    bio: 'A living crystal that splits time like light. Only appears to those who have gone beyond human.',
    unlockHint: 'Go beyond level 30.',
    colors: { a: '#FFFFFF', b: '#7CF7FF', c: '#FF7CF2', glow: '#BFF6FF' },
  },
  chrono: {
    id: 'chrono', name: 'Chrono', title: 'Keeper of the Last Millisecond', role: 'guardian',
    bio: 'The ancient hourglass at the end of the road. It has waited a very long time for someone like you.',
    unlockHint: 'Reach level 50.',
    colors: { a: '#FFE29A', b: '#6B4BC9', c: '#1A1036', glow: '#FFC857' },
  },
};

export const CAST_ORDER: CastId[] = ['milli', 'tock', 'bloop', 'volta', 'glitch', 'kaboom', 'nyx', 'aurum', 'prism', 'chrono'];
