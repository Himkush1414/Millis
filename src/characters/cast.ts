/** The Millis cast: four original characters, painted in scripts/characters. See docs/DECISIONS.md §27. */
import type { CastId } from '@/engine/progress';

export type Expression = 'idle' | 'cheer' | 'wow' | 'hype' | 'sad' | 'determined';

export interface CastMember {
  id: CastId;
  name: string;
  title: string;
  bio: string;
  /** How the player unlocks them (shown on locked cards). */
  unlockHint: string;
  /** The character's own light: rim, halo and name. */
  colors: { glow: string };
  role: 'hero' | 'mentor' | 'beast' | 'legend';
}

export const CAST: Record<CastId, CastMember> = {
  milli: {
    id: 'milli', name: 'Milli', title: 'The Spark', role: 'hero',
    bio: 'The spark that jumps the instant you react. Lives one millisecond at a time.',
    unlockHint: 'Always with you.',
    colors: { glow: '#5EF2FF' },
  },
  ohm: {
    id: 'ohm', name: 'Ohm', title: 'The Mentor', role: 'mentor',
    bio: 'Steady as resistance. Teaches the first levels and never rushes you.',
    unlockHint: 'Always with you.',
    colors: { glow: '#2EE6D0' },
  },
  surge: {
    id: 'surge', name: 'Surge', title: 'The Beast', role: 'beast',
    bio: 'Raw voltage. Shows up when the breaks stop and the speed doubles.',
    unlockHint: 'Reach level 15: Beast Mode.',
    colors: { glow: '#FF5A4D' },
  },
  zenith: {
    id: 'zenith', name: 'Zenith', title: 'The Legend', role: 'legend',
    bio: 'The top of the curve. Only answers to those who refuse to slow down.',
    unlockHint: 'Reach level 20: Legendary.',
    colors: { glow: '#FFD45E' },
  },
};

export const CAST_ORDER: CastId[] = ['milli', 'ohm', 'surge', 'zenith'];
