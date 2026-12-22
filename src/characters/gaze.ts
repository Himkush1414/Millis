/**
 * Where the player last touched, in window coordinates. Characters glance toward it.
 * Fed by a non-capturing touch listener at the app root (src/app/_layout.tsx), so it never
 * interferes with game input.
 */
type Listener = (x: number, y: number) => void;
const listeners = new Set<Listener>();

export function setGaze(x: number, y: number) {
  for (const l of listeners) l(x, y);
}

export function onGaze(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
