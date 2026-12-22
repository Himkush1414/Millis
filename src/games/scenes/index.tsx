/** Looks up a game's painted world and draws it across the whole screen, lined up with the stage. */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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
        </Defs>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#sky-${id})`} />
        <Art />
      </Svg>
    </View>
  );
});
