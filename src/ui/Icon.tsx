/** Millis icon set: hand-built 24×24 icons, heavy strokes with round caps, solid where a shape allows. */
import { memo } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'play' | 'pause' | 'back' | 'settings' | 'stats' | 'cast' | 'map' | 'key' | 'lock' | 'check' | 'close'
  | 'volume' | 'mute' | 'star' | 'trophy' | 'bolt' | 'cart' | 'refresh' | 'info' | 'eye' | 'grid'
  | 'heart' | 'chevron' | 'flag' | 'home' | 'bug' | 'music' | 'vibrate' | 'timer' | 'target'
  | 'tap' | 'hold' | 'drag' | 'swipe' | 'two' | 'ear' | 'warn' | 'plus' | 'minus';

const D: Record<IconName, string> = {
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8 5v14M16 5v14',
  back: 'M15 5l-7 7 7 7',
  settings: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.4h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4z',
  stats: 'M5 20V11M12 20V4M19 20v-6',
  cast: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-7 7-7s7 3.1 7 7M16 3.5a4 4 0 0 1 0 7.5M18 14.5c2.4.9 4 3.2 4 6.5',
  map: 'M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4zM9 4v13M15 6.5v13',
  key: 'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM10.9 10.9L20 20M16 16l2.6-2.6M18.6 18.6l2.1-2.1',
  lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  check: 'M4.5 12.5l5 5 10-11',
  close: 'M6 6l12 12M18 6L6 18',
  volume: 'M4 9.5h4l5-4v13l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  mute: 'M4 9.5h4l5-4v13l-5-4H4zM17 9.5l5 5M22 9.5l-5 5',
  star: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7M10 17h4',
  bolt: 'M13 2.5L5 13.5h6l-1 8 8-11h-6z',
  cart: 'M3 4h2.5l2.2 11h10.6L20.5 8H7M9.5 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  info: 'M12 11v6M12 7.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z',
  grid: 'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z',
  heart: 'M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.1-8.5 11.2-8.5 11.2z',
  chevron: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  flag: 'M5.5 21V4M5.5 4h13l-3.2 4.2 3.2 4.3h-13z',
  // What your finger does: a fingertip, with rings, a ring that fills, arrows, or a twin.
  tap: 'M12 21c-3.3 0-5-2.4-5-5.2V12a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3.8c0 2.8-1.7 5.2-5 5.2zM12 6.5V3M6.8 7.2L4.6 5M17.2 7.2L19.4 5',
  hold: 'M12 21a9 9 0 1 0-9-9M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z',
  drag: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 9l-3 3 3 3M19 9l3 3-3 3',
  swipe: 'M3 12h17M14 6l6 6-6 6',
  two: 'M7.5 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM16.5 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  ear: 'M7 10a5.5 5.5 0 1 1 9.4 3.9c-1.4 1.4-1.9 2.1-1.9 3.6a3.2 3.2 0 0 1-5.6 2.1M10 10a2.5 2.5 0 0 1 5 0',
  warn: 'M12 3.5L22 20H2zM12 10v4.5M12 17.2v.01',
  home: 'M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5',
  bug: 'M8 9h8v6a4 4 0 0 1-8 0zM12 9V5M9 5.5l1.5 1.5M15 5.5L13.5 7M4 12h4M16 12h4M4.5 17.5L8 16M19.5 17.5L16 16',
  music: 'M9 18V6l11-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',
  vibrate: 'M8 3.5h8v17H8zM4.5 8v8M19.5 8v8M2 10v4M22 10v4',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M10 2.5h4',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12.5a.5.5 0 1 0 0-1',
};

const FILLED = new Set<IconName>(['play', 'star', 'bolt', 'heart', 'flag', 'two']);

export const Icon = memo(function Icon({ name, size = 22, color = '#fff', strokeWidth = 2.6 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const filled = FILLED.has(name);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'pause' ? (
        <>
          <Rect x={6.5} y={5} width={3.5} height={14} rx={1.2} fill={color} />
          <Rect x={14} y={5} width={3.5} height={14} rx={1.2} fill={color} />
        </>
      ) : (
        <Path d={D[name]} fill={filled ? color : 'none'} stroke={color} strokeWidth={filled ? 2 : strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {name === 'settings' ? <Circle cx={12} cy={12} r={0.01} fill={color} /> : null}
    </Svg>
  );
});
