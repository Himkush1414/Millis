/**
 * Native input surface (Android / iOS): the responder system with every changed touch,
 * so multi-touch works. Coordinates are converted to logical stage units.
 */
import { useRef } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type NativeTouchEvent } from 'react-native';
import { now } from '@/engine/timing';
import { touchTime } from './touchTime';

export interface RawPointer {
  id: number;
  x: number;
  y: number;
  /** performance.now()-based timestamp. */
  perf: number;
}

export interface InputSurfaceProps {
  scale: number;
  onDown(p: RawPointer): void;
  onMove(p: RawPointer): void;
  onUp(p: RawPointer): void;
}

export function InputSurface({ scale, onDown, onMove, onUp }: InputSurfaceProps) {
  const active = useRef(new Set<number>());

  const each = (e: GestureResponderEvent, fn: (t: NativeTouchEvent) => void) => {
    const list = e.nativeEvent.changedTouches?.length ? e.nativeEvent.changedTouches : [e.nativeEvent];
    for (const t of list) fn(t);
  };
  const toPointer = (t: NativeTouchEvent): RawPointer => ({
    id: Number(t.identifier ?? 0),
    x: t.locationX / scale,
    y: t.locationY / scale,
    perf: touchTime(t.timestamp, now()),
  });

  const start = (e: GestureResponderEvent) =>
    each(e, (t) => {
      const id = Number(t.identifier ?? 0);
      if (active.current.has(id)) return;
      active.current.add(id);
      onDown(toPointer(t));
    });
  /** The first finger of a new touch. Any finger still on the books is one whose end never arrived. */
  const begin = (e: GestureResponderEvent) => {
    const perf = now();
    for (const id of active.current) onUp({ id, x: -1, y: -1, perf });
    active.current.clear();
    start(e);
  };
  const move = (e: GestureResponderEvent) => {
    // On move, report every active touch (changedTouches can be partial on Android).
    const list = e.nativeEvent.touches?.length ? e.nativeEvent.touches : [e.nativeEvent];
    for (const t of list) if (active.current.has(Number(t.identifier ?? 0))) onMove(toPointer(t));
  };
  const end = (e: GestureResponderEvent) =>
    each(e, (t) => {
      const id = Number(t.identifier ?? 0);
      if (!active.current.has(id)) return;
      active.current.delete(id);
      onUp(toPointer(t));
    });
  const endAll = (e: GestureResponderEvent) => {
    end(e);
    const perf = now();
    for (const id of active.current) onUp({ id, x: -1, y: -1, perf });
    active.current.clear();
  };

  return (
    <View
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={begin}
      onResponderStart={start}
      onResponderMove={move}
      onResponderEnd={end}
      onResponderRelease={endAll}
      onResponderTerminate={endAll}
    />
  );
}
