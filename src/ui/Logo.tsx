/**
 * The Millis logo, drawn from the same geometry as the generated assets
 * (assets/brand/geometry.json): a tick ring (milliseconds), a spark at zero,
 * and an "M" made from a reaction pulse.
 */
import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import geometry from '../../assets/brand/geometry.json';

const G0 = geometry;
const C = G0.colors;
const { size: S, center: c, ringRadius: R } = G0.mark;

export const MarkTicks = memo(function MarkTicks({ size, compact, color }: { size: number; compact?: boolean; color?: string }) {
  const count = compact ? 12 : 60;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`}>
      <Defs>
        <LinearGradient id="ring" gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="472" y2="472">
          <Stop offset="0" stopColor={C.cyan} stopOpacity={0.95} />
          <Stop offset="1" stopColor={C.violet} stopOpacity={0.75} />
        </LinearGradient>
      </Defs>
      {Array.from({ length: count }, (_, i) => {
        if (i === 0) return null;
        const major = compact || i % 5 === 0;
        const a = (i / count) * Math.PI * 2 - Math.PI / 2;
        const len = compact ? 34 : major ? 30 : 14;
        const r1 = R - len;
        return (
          <Line
            key={i}
            x1={c + Math.cos(a) * r1}
            y1={c + Math.sin(a) * r1}
            x2={c + Math.cos(a) * R}
            y2={c + Math.sin(a) * R}
            stroke={color ?? 'url(#ring)'}
            strokeWidth={compact ? 20 : major ? 9 : 5}
            strokeLinecap="round"
            opacity={major ? 1 : 0.55}
          />
        );
      })}
    </Svg>
  );
});

export const MarkPulse = memo(function MarkPulse({ size, color, width }: { size: number; color?: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`}>
      <Defs>
        <LinearGradient id="pulse" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={C.cyan} />
          <Stop offset="0.55" stopColor={C.violet} />
          <Stop offset="1" stopColor={C.gold} />
        </LinearGradient>
      </Defs>
      <Path d={G0.mark.pulse} fill="none" stroke={color ?? 'url(#pulse)'} strokeWidth={width ?? G0.mark.pulseWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
});

export const MarkSpark = memo(function MarkSpark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`}>
      <Defs>
        <RadialGradient id="spark" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.35" stopColor={C.cyan} />
          <Stop offset="1" stopColor={C.cyan} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c - R + 6} r={34} fill="url(#spark)" />
      <Circle cx={c} cy={c - R + 6} r={11} fill="#FFFFFF" />
    </Svg>
  );
});

/** The complete static mark. */
export function LogoMark({ size = 120, compact }: { size?: number; compact?: boolean }) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: 'absolute' }}>
        <MarkTicks size={size} compact={compact} />
      </View>
      <View style={{ position: 'absolute' }}>
        <MarkSpark size={size} />
      </View>
      <View style={{ position: 'absolute' }}>
        <MarkPulse size={size} width={compact ? G0.mark.pulseWidth * 1.35 : undefined} />
      </View>
    </View>
  );
}

export const WORDMARK = G0.wordmark;

/** One wordmark letter (index into geometry.wordmark.paths), for staggered reveals. */
export function WordmarkLetter({ index, height, color = C.white }: { index: number; height: number; color?: string }) {
  const W = G0.wordmark;
  const scale = height / W.height;
  return (
    <Svg width={W.width * scale} height={height} viewBox={`0 0 ${W.width} ${W.height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      <G>
        <Path d={W.paths[index] ?? ''} fill="none" stroke={color} strokeWidth={W.stroke} strokeLinecap="round" strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

export function Wordmark({ height = 40, color = C.white }: { height?: number; color?: string }) {
  const W = G0.wordmark;
  const scale = height / W.height;
  return (
    <Svg width={W.width * scale} height={height} viewBox={`0 0 ${W.width} ${W.height}`}>
      {W.paths.map((d, i) => (
        <Path key={i} d={d} fill="none" stroke={color} strokeWidth={W.stroke} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}
