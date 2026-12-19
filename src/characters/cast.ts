/** The Millis cast: four original characters. See docs/DECISIONS.md → "Characters". */
import type { CastId } from '@/engine/progress';

export type Expression = 'idle' | 'cheer' | 'wow' | 'hype' | 'sad' | 'determined';

export interface CastMember {
  id: CastId;
  name: string;
  title: string;
  bio: string;
  /** How the player unlocks them (shown on locked cards). */
  unlockHint: string;
  /** a → b body gradient, c accent, glow halo. */
  colors: { a: string; b: string; c: string; glow: string };
  role: 'hero' | 'mentor' | 'beast' | 'legend';
  /** Which generated voice blips this character speaks with. */
  voice: 'milli' | 'tock' | 'kaboom' | 'aurum';
}

export const CAST: Record<CastId, CastMember> = {
  milli: {
    id: 'milli', name: 'Milli', title: 'The Spark', role: 'hero', voice: 'milli',
    bio: 'The spark that jumps the instant you react. Lives one millisecond at a time.',
    unlockHint: 'Always with you.',
    colors: { a: '#7FF6FF', b: '#1E7BFF', c: '#E8FDFF', glow: '#5EF2FF' },
  },
  ohm: {
    id: 'ohm', name: 'Ohm', title: 'The Mentor', role: 'mentor', voice: 'tock',
    bio: 'Steady as resistance. Teaches the first levels and never rushes you.',
    unlockHint: 'Always with you.',
    colors: { a: '#5FF0D6', b: '#13806F', c: '#0E3B36', glow: '#2EE6D0' },
  },
  surge: {
    id: 'surge', name: 'Surge', title: 'The Beast', role: 'beast', voice: 'kaboom',
    bio: 'Raw voltage. Shows up when the breaks stop and the speed doubles.',
    unlockHint: 'Reach level 15: Beast Mode.',
    colors: { a: '#FF7A45', b: '#C8102E', c: '#FFB36B', glow: '#FF3B3B' },
  },
  zenith: {
    id: 'zenith', name: 'Zenith', title: 'The Legend', role: 'legend', voice: 'aurum',
    bio: 'The top of the curve. Only answers to those who refuse to slow down.',
    unlockHint: 'Reach level 20: Legendary.',
    colors: { a: '#FFE08A', b: '#D99A1E', c: '#9A6BFF', glow: '#FFD45E' },
  },
};

export const CAST_ORDER: CastId[] = ['milli', 'ohm', 'surge', 'zenith'];
