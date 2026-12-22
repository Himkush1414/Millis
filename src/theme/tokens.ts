/**
 * Millis design system tokens. Every color, size, radius and motion value in the app
 * comes from here. See docs/DECISIONS.md → "Design system".
 */
import type { TierId } from '@/engine/tiers';

/** The app icon's colours, shared with the splash (scripts/generate-assets.mjs, app.config.ts). */
export const coral = { base: '#FF6B57', ray: '#FF8268', ground: '#E0415C', near: '#C42F55' } as const;

export const palette = {
  /** The deepest colour in the app: a warm indigo, never black. Also the outline ("lip") ink. */
  ink: '#12103A',
  /** Card face, raised card face (buttons, tiles), and the lip under both. */
  surface: '#262B66',
  surfaceHi: '#363D88',
  lip: '#171A46',
  well: 'rgba(12,10,40,0.45)',
  text: '#FFFFFF',
  textDim: '#C9D0F5',
  textMute: '#A3ACE0',
  spark: '#5EF2FF',
  violet: '#8C6BFF',
  gold: '#FFC857',
  // Semantic colors. Never used alone: always paired with a shape or icon.
  good: '#3DF5A8',
  bad: '#FF4D6D',
  warn: '#FFB347',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export interface TierTheme {
  id: TierId;
  /** Main accent: buttons, progress, glows. */
  primary: string;
  /** Secondary accent: gradients, particles. */
  secondary: string;
  /** Third accent for holographic tiers. */
  tertiary: string;
  /** Text on primary. */
  onPrimary: string;
  /** Music track key. */
  music: 'calm' | 'rising' | 'beast' | 'legendary';
}

export const tierThemes: Record<TierId, TierTheme> = {
  warmup: {
    id: 'warmup', primary: '#2EE6D0', secondary: '#3FA9FF', tertiary: '#9AF7EA',
    onPrimary: '#04201C', music: 'calm',
  },
  rising: {
    id: 'rising', primary: '#FFB020', secondary: '#FF7A3D', tertiary: '#FFE08A',
    onPrimary: '#2A1600', music: 'rising',
  },
  beast: {
    id: 'beast', primary: '#FF5A4D', secondary: '#FF9F1C', tertiary: '#FFD0A0',
    onPrimary: '#3A0508', music: 'beast',
  },
  legendary: {
    id: 'legendary', primary: '#FFD45E', secondary: '#A66BFF', tertiary: '#FF8AD8',
    onPrimary: '#2A1C00', music: 'legendary',
  },
  beyond: {
    id: 'beyond', primary: '#EAF6FF', secondary: '#7CF7FF', tertiary: '#FF7CF2',
    onPrimary: '#0B0E24', music: 'legendary',
  },
};

export const fonts = {
  display: 'Unbounded_800ExtraBold',
  displaySemi: 'Unbounded_600SemiBold',
  displayRegular: 'Unbounded_400Regular',
  body: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_800ExtraBold',
} as const;

/** Type scale (font size / line height). */
export const type = {
  hero: { fontSize: 44, lineHeight: 50 },
  display: { fontSize: 32, lineHeight: 38 },
  title: { fontSize: 22, lineHeight: 28 },
  heading: { fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 23 },
  small: { fontSize: 15, lineHeight: 21 },
  caption: { fontSize: 13, lineHeight: 18 },
  micro: { fontSize: 12, lineHeight: 16 },
} as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 56 } as const;
export const radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 } as const;

/** Depth: a solid lip under every raised thing, instead of shadows or glow. Pressing closes it. */
export const LIP = { lg: 7, md: 6, sm: 4 } as const;

/** Durations in ms. Curves and springs live in src/anim/motion.tsx. */
export const motion = {
  instant: 90,
  fast: 150,
  base: 220,
  slow: 400,
  cinematic: 900,
} as const;

/** Minimum touch target (dp). */
export const TOUCH_MIN = 48;

export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

/** Linear blend between two hex colors (t in 0..1). */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.replace('#', ''), 16);
  const pb = parseInt(b.replace('#', ''), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
}
