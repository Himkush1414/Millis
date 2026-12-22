/**
 * Optional drawn art for the cast. Drop files at
 *
 *   assets/characters/<id>/<expression>.png   (or .webp)
 *
 * e.g. assets/characters/milli/cheer.png, and the Character component shows them instead
 * of the built-in vector drawing. No code changes: Metro's require.context picks up every
 * file in the folder at bundle time (restart `npx expo start` after adding files).
 *
 * Missing expressions fall back to the character's idle image, then to the vector art.
 * Square images with transparent backgrounds work best (at least 512×512).
 */
import type { ImageSourcePropType } from 'react-native';
import type { CastId } from '@/engine/progress';
import type { Expression } from './cast';

type Ctx = { keys(): string[]; (key: string): ImageSourcePropType };
type ReqWithContext = { context?: (dir: string, deep: boolean, filter: RegExp) => Ctx };

const ART = new Map<string, ImageSourcePropType>();

function load() {
  // require.context is a Metro feature (enabled by Expo). Jest has no such thing, so guard it.
  if (typeof (require as unknown as ReqWithContext).context !== 'function') return;
  const ctx = require.context('../../assets/characters', true, /\.(png|webp)$/) as unknown as Ctx;
  for (const key of ctx.keys()) {
    const m = /^\.\/([a-z]+)\/([a-z]+)\.(png|webp)$/.exec(key);
    if (m) ART.set(`${m[1]}/${m[2]}`, ctx(key));
  }
}
load();

/** The drawn image for a character and expression, if one has been added. */
export function characterArt(id: CastId, expression: Expression): ImageSourcePropType | null {
  return ART.get(`${id}/${expression}`) ?? ART.get(`${id}/idle`) ?? null;
}
