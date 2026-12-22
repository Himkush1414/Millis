/**
 * Optional drawn art for the cast. Drop files at
 *
 *   assets/characters/<id>/<expression>.png    (or .webp) a still picture
 *   assets/characters/<id>/<expression>.json   a Lottie animation (phones only)
 *
 * and the Character component shows them instead of the built-in drawing. No code changes:
 * Metro's require.context picks up every file at bundle time (restart `npx expo start`
 * after adding files). See assets/characters/README.md for sizes.
 */
import type { ImageSourcePropType } from 'react-native';
import type { CastId } from '@/engine/progress';
import type { Expression } from './cast';
import { PLAYS_LOTTIE } from './LottieArt';

export type Art = { kind: 'image'; source: ImageSourcePropType } | { kind: 'lottie'; source: object };
export interface ArtFiles {
  keys(): string[];
  (key: string): unknown;
}

/** Sorts files into `<id>/<expression>` slots. An animation wins over a picture where it can play. */
export function indexArt(files: ArtFiles, playsLottie: boolean): Map<string, Art> {
  const art = new Map<string, Art>();
  for (const key of files.keys()) {
    const m = /^\.\/([a-z]+)\/([a-z]+)\.(png|webp|json)$/.exec(key);
    if (!m) continue;
    const slot = `${m[1]}/${m[2]}`;
    if (m[3] !== 'json') {
      if (!art.has(slot)) art.set(slot, { kind: 'image', source: files(key) as ImageSourcePropType });
    } else if (playsLottie) art.set(slot, { kind: 'lottie', source: files(key) as object });
  }
  return art;
}

/** The art for an expression, else the character's idle art, else null: use the built-in drawing. */
export function findArt(art: Map<string, Art>, id: CastId, expression: Expression): Art | null {
  return art.get(`${id}/${expression}`) ?? art.get(`${id}/idle`) ?? null;
}

type ReqWithContext = { context?: unknown };
// require.context is a Metro feature. Jest has no such thing, so guard it.
const hasContext = typeof (require as unknown as ReqWithContext).context === 'function';
const ART = hasContext ? indexArt(require.context('../../assets/characters', true, /\.(png|webp|json)$/) as unknown as ArtFiles, PLAYS_LOTTIE) : new Map<string, Art>();

export const characterArt = (id: CastId, expression: Expression) => findArt(ART, id, expression);
