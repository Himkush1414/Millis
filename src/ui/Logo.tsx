/** The Millis logo, from the same geometry as the generated pictures (assets/brand/geometry.json). */
import { memo } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import geometry from '../../assets/brand/geometry.json';
import { brand, palette } from '@/theme/tokens';

const W = geometry.wordmark;
const M = geometry.mark;
const PAD = 6;
const VIEW_W = W.width + PAD * 2;
const VIEW_H = W.height + PAD;

export const wordmarkHeight = (width: number) => (width * VIEW_H) / VIEW_W;

/** Where the mark sits when it is the first letter of a name this wide, and how large it is. */
export function markInWordmark(width: number) {
  const u = width / VIEW_W;
  const x = W.sparks[0]![0]!; // the spark is in the middle of the M
  return { x: (x + PAD) * u, y: (W.height / 2) * u, size: (2 * x - 2) * u };
}

const line = { fill: 'none', strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/** White cooling toward the foot, as if lit from above. */
function Lit({ id, height }: { id: string; height: number }) {
  return (
    <Defs>
      <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
        <Stop offset="0.45" stopColor="#FFFFFF" />
        <Stop offset="1" stopColor={brand.cool} />
      </LinearGradient>
    </Defs>
  );
}

const Sparks = ({ at }: { at: number[][] }) => at.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill={brand.spark} />);

/** The name. Its dots are the sparks you tap in the game. */
export const Wordmark = memo(function Wordmark({ height = 40 }: { height?: number }) {
  return (
    <Svg width={(VIEW_W * height) / VIEW_H} height={height} viewBox={`${-PAD} 0 ${VIEW_W} ${VIEW_H}`}>
      <Lit id="word" height={W.height} />
      <Path d={W.path} {...line} strokeWidth={W.stroke} stroke={palette.ink} strokeOpacity={0.35} transform="translate(0 5)" />
      <Path d={W.thin.path} {...line} strokeWidth={W.thin.stroke} stroke={palette.ink} strokeOpacity={0.35} transform="translate(0 5)" />
      <Path d={W.path} {...line} strokeWidth={W.stroke} stroke="url(#word)" />
      <Path d={W.thin.path} {...line} strokeWidth={W.thin.stroke} stroke="url(#word)" />
      <Sparks at={W.sparks} />
    </Svg>
  );
});

/** An M whose valley is a ring around a spark. */
export const Mark = memo(function Mark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${M.box} ${M.box}`}>
      <Lit id="mark" height={M.box} />
      <Path d={M.path} {...line} strokeWidth={M.stroke} stroke="url(#mark)" />
      <Sparks at={[M.spark]} />
    </Svg>
  );
});
