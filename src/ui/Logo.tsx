/** The Millis wordmark, from the same geometry as the generated pictures (assets/brand/geometry.json). */
import { memo } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import geometry from '../../assets/brand/geometry.json';
import { palette } from '@/theme/tokens';

const W = geometry.wordmark;

/** The wordmark as a moulded sign: white letters, a warm underside, standing on an ink lip. */
export const Wordmark = memo(function Wordmark({ height = 40 }: { height?: number }) {
  const pad = 16;
  const vh = W.height + pad * 2 + 8;
  const scale = height / vh;
  const d = W.paths.join(' ');
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={(W.width + pad * 2) * scale} height={height} viewBox={`${-pad} ${-pad} ${W.width + pad * 2} ${vh}`}>
      <Defs>
        <LinearGradient id="word" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={W.height}>
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor="#FFF3C9" />
          <Stop offset="1" stopColor="#FFC93C" />
        </LinearGradient>
      </Defs>
      <Path d={d} {...line} stroke={palette.ink} strokeWidth={W.stroke + 20} transform="translate(0 8)" />
      <Path d={d} {...line} stroke={palette.ink} strokeWidth={W.stroke + 16} />
      <Path d={d} {...line} stroke="url(#word)" strokeWidth={W.stroke + 3} />
    </Svg>
  );
});
