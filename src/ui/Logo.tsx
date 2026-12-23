/** The Millis wordmark, from the same geometry as the generated pictures (assets/brand/geometry.json). */
import { memo } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import geometry from '../../assets/brand/geometry.json';
import { brand, palette } from '@/theme/tokens';

const W = geometry.wordmark;

/** The wordmark: fine white strokes cooling toward the foot. The two dots are the light in the name. */
export const Wordmark = memo(function Wordmark({ height = 40 }: { height?: number }) {
  const pad = 10;
  const vh = W.height + pad * 2;
  const scale = height / vh;
  const line = { fill: 'none', strokeWidth: W.stroke, strokeLinejoin: 'round' } as const;
  return (
    <Svg width={(W.width + pad * 2) * scale} height={height} viewBox={`${-pad} ${-pad} ${W.width + pad * 2} ${vh}`}>
      <Defs>
        <LinearGradient id="word" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={W.height}>
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.5" stopColor="#F2F7FF" />
          <Stop offset="1" stopColor="#A9C4F5" />
        </LinearGradient>
      </Defs>
      <Path d={W.paths.join(' ')} {...line} stroke={palette.ink} strokeOpacity={0.35} transform="translate(0 4)" />
      <Path d={W.paths.join(' ')} {...line} stroke="url(#word)" />
      <Path d={W.dots.join(' ')} {...line} stroke={brand.dot} />
    </Svg>
  );
});
