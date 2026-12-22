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
  /** a → b body, c → d accent (Milli's bolt, Zenith's robe), and the character's own light. */
  colors: { a: string; b: string; c: string; d: string; glow: string };
  role: 'hero' | 'mentor' | 'beast' | 'legend';
  /** Which generated voice blips this character speaks with. */
  voice: 'milli' | 'tock' | 'kaboom' | 'aurum';
}

export const CAST: Record<CastId, CastMember> = {
  milli: {
    id: 'milli', name: 'Milli', title: 'The Spark', role: 'hero', voice: 'milli',
    bio: 'The spark that jumps the instant you react. Lives one millisecond at a time.',
    unlockHint: 'Always with you.',
    colors: { a: '#7FE9FF', b: '#1F7DFF', c: '#FFF07A', d: '#FFB020', glow: '#5EF2FF' },
  },
  ohm: {
    id: 'ohm', name: 'Ohm', title: 'The Mentor', role: 'mentor', voice: 'tock',
    bio: 'Steady as resistance. Teaches the first levels and never rushes you.',
    unlockHint: 'Always with you.',
    colors: { a: '#6FF0D2', b: '#169C88', c: '#FFB020', d: '#7A3B1E', glow: '#2EE6D0' },
  },
  surge: {
    id: 'surge', name: 'Surge', title: 'The Beast', role: 'beast', voice: 'kaboom',
    bio: 'Raw voltage. Shows up when the breaks stop and the speed doubles.',
    unlockHint: 'Reach level 15: Beast Mode.',
    colors: { a: '#FF7A45', b: '#D3202F', c: '#FFE7B0', d: '#F2C46A', glow: '#FF5A4D' },
  },
  zenith: {
    id: 'zenith', name: 'Zenith', title: 'The Legend', role: 'legend', voice: 'aurum',
    bio: 'The top of the curve. Only answers to those who refuse to slow down.',
    unlockHint: 'Reach level 20: Legendary.',
    colors: { a: '#FFEFA6', b: '#F2A81D', c: '#9A6BFF', d: '#4A2A9A', glow: '#FFD45E' },
  },
};

export const CAST_ORDER: CastId[] = ['milli', 'ohm', 'surge', 'zenith'];
