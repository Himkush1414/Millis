/** Plays a dropped-in Lottie animation. The player is only loaded when there is one to play. */
import { lazy, Suspense } from 'react';

const Player = lazy(() => import('lottie-react-native'));
export const PLAYS_LOTTIE = true;

export function LottieArt({ source, size, moving }: { source: object; size: number; moving: boolean }) {
  return (
    <Suspense fallback={null}>
      <Player source={source as never} autoPlay={moving} loop={moving} progress={moving ? undefined : 0} style={{ width: size, height: size }} />
    </Suspense>
  );
}
