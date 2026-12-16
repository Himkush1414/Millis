/**
 * Millis design system tokens. Every color, size, radius and motion value in the app
 * comes from here. See docs/DECISIONS.md → "Design system".
 */
import type { TierId } from '@/engine/tiers';

export const palette = {
  ink: '#07080F',
  ink2: '#0C0E1A',
  ink3: '#141729',
  glass: 'rgba(255,255,255,0.06)',
  glassStrong: 'rgba(255,255,255,0.10)',
  stroke: 'rgba(255,255,255,0.10)',
  strokeStrong: 'rgba(255,255,255,0.22)',
  text: '#F4F6FF',
  textDim: '#A9B0C9',
  textMute: '#6B7290',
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
  /** Background gradient, top → bottom. */
  bg: readonly [string, string, string];
  /** Glow color (with alpha) for soft halos. */
  glow: string;
  /** Text on primary. */
  onPrimary: string;
  /** Music track key. */
  music: 'calm' | 'rising' | 'beast' | 'legendary';
}

export const tierThemes: Record<TierId, TierTheme> = {
  warmup: {
    id: 'warmup', primary: '#2EE6D0', secondary: '#3FA9FF', tertiary: '#9AF7EA',
    bg: ['#05191C', '#071822', '#07080F'], glow: 'rgba(46,230,208,0.35)', onPrimary: '#04201C', music: 'calm',
  },
  rising: {
    id: 'rising', primary: '#FFB020', secondary: '#FF7A3D', tertiary: '#FFE08A',
    bg: ['#1F1306', '#1A0F08', '#07080F'], glow: 'rgba(255,176,32,0.35)', onPrimary: '#2A1600', music: 'rising',
  },
  beast: {
    id: 'beast', primary: '#FF3B3B', secondary: '#FF8A00', tertiary: '#FFD0A0',
    bg: ['#260509', '#1A0508', '#07080F'], glow: 'rgba(255,59,59,0.40)', onPrimary: '#2A0004', music: 'beast',
  },
  legendary: {
    id: 'legendary', primary: '#FFD45E', secondary: '#A66BFF', tertiary: '#FF8AD8',
    bg: ['#1B1030', '#140B22', '#07080F'], glow: 'rgba(255,212,94,0.38)', onPrimary: '#2A1C00', music: 'legendary',
  },
  beyond: {
    id: 'beyond', primary: '#EAF6FF', secondary: '#7CF7FF', tertiary: '#FF7CF2',
    bg: ['#0E1030', '#160B2E', '#050509'], glow: 'rgba(160,240,255,0.38)', onPrimary: '#0B0E24', music: 'legendary',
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
  small: { fontSize: 14, lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 16 },
  micro: { fontSize: 10, lineHeight: 13 },
} as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 56 } as const;
export const radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 } as const;

/** Elevation: soft colored glow rather than hard drop shadows. */
export const glow = (color: string, intensity = 1) => ({
  shadowColor: color,
  shadowOpacity: 0.55 * intensity,
  shadowRadius: 18 * intensity,
  shadowOffset: { width: 0, height: 0 },
  elevation: Math.round(8 * intensity),
});

export const motion = {
  instant: 90,
  fast: 160,
  base: 260,
  slow: 450,
  cinematic: 900,
  spring: { damping: 14, stiffness: 180, mass: 0.8 },
  springSoft: { damping: 18, stiffness: 120, mass: 1 },
  springPop: { damping: 9, stiffness: 260, mass: 0.6 },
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
