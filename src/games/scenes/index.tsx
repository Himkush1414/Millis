/** Looks up a game's painted world and draws it across the whole screen, lined up with the stage. */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { scenesA } from './a';
import { scenesB } from './b';
import { scenesC } from './c';
import type { Scene } from './types';

export const SCENES: Record<string, Scene> = { ...scenesA, ...scenesB, ...scenesC };

export interface SceneViewProps {
  id: string;
  width: number;
  height: number;
  /** Where the stage sits on screen, and its scale, so scene and game share coordinates. */
  stageX: number;
  stageY: number;
  scale: number;
}

export const SceneView = memo(function SceneView({ id, width, height, stageX, stageY, scale }: SceneViewProps) {
  const scene = SCENES[id];
  if (!scene) return null;
  const x = -stageX / scale;
  const y = -stageY / scale;
  const w = width / scale;
  const h = height / scale;
  const { Art, sky } = scene;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: sky[1] }]}>
      <Svg width={width} height={height} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky[0]} />
            <Stop offset="1" stopColor={sky[1]} />
          </LinearGradient>
          <RadialGradient id="keyLight" cx="0.3" cy="0.06" r="0.85" fx="0.3" fy="0.06">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.17} />
            <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.05} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="keyShade" x1="0" y1="0" x2="0.25" y2="1">
            <Stop offset="0.35" stopColor="#0B0A2A" stopOpacity={0} />
            <Stop offset="1" stopColor="#0B0A2A" stopOpacity={0.34} />
          </LinearGradient>
        </Defs>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#sky-${id})`} />
        <Art />
        {/* one light for all fifty places: from the upper left, as on the faces */}
        <Rect x={x} y={y} width={w} height={h} fill="url(#keyShade)" />
        <Rect x={x} y={y} width={w} height={h} fill="url(#keyLight)" />
      </Svg>
    </View>
  );
});
