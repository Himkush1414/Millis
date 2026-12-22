/** Shared high-resolution timing helpers. */
export function now(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function formatMs(ms: number): string {
  return `${Math.round(ms)}`;
}

export function average(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const s = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? (s[mid] as number) : ((s[mid - 1] as number) + (s[mid] as number)) / 2;
}

/**
 * A fun, approximate comparison of a reaction time against typical human figures.
 * Labelled "approximate" in the UI. Figures from docs/RESEARCH.md.
 */
export interface RtComparison {
  label: string;
  detail: string;
}

const BANDS: readonly { max: number; label: string; detail: string }[] = [
  { max: 170, label: 'Sprinter reflexes', detail: 'Olympic sprinters react to the gun in roughly 150 to 190 ms.' },
  { max: 220, label: 'Faster than most', detail: 'Quicker than the ~220 ms average for a simple visual reaction.' },
  { max: 270, label: 'Sharp and steady', detail: 'Right around the typical human range of 200 to 270 ms.' },
  { max: 350, label: 'Solid human speed', detail: 'Choice reactions usually take 300 to 400 ms. You are in good company.' },
  { max: 500, label: 'Thoughtful', detail: 'Decisions add time. Every choice you add costs milliseconds (Hick\'s law).' },
  { max: Infinity, label: 'Warming up', detail: 'Reactions get faster with focus and practice.' },
];

export function compareRt(ms: number): RtComparison {
  const band = BANDS.find((b) => ms <= b.max) ?? (BANDS[BANDS.length - 1] as (typeof BANDS)[number]);
  return { label: band.label, detail: band.detail };
}
