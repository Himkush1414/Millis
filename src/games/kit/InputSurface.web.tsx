/**
 * Web input surface: DOM pointer events (mouse, pen and multi-touch) with
 * high-resolution event timestamps. Prevents scrolling and context menus.
 */
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type { InputSurfaceProps, RawPointer } from './InputSurface';

export type { InputSurfaceProps, RawPointer } from './InputSurface';

export function InputSurface({ scale, onDown, onMove, onUp }: InputSurfaceProps) {
  const ref = useRef<object | null>(null);
  const handlers = useRef({ onDown, onMove, onUp, scale });
  handlers.current = { onDown, onMove, onUp, scale };

  useEffect(() => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!el || typeof el.addEventListener !== 'function') return;
    el.style.touchAction = 'none';
    el.style.userSelect = 'none';
    (el.style as unknown as Record<string, string>).webkitUserSelect = 'none';
    el.style.cursor = 'crosshair';
    const active = new Set<number>();
    const toP = (e: PointerEvent): RawPointer => {
      const r = el.getBoundingClientRect();
      const s = handlers.current.scale;
      return { id: e.pointerId, x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s, perf: e.timeStamp || performance.now() };
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      if (e.button !== undefined && e.button > 0) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
      active.add(e.pointerId);
      handlers.current.onDown(toP(e));
    };
    const move = (e: PointerEvent) => {
      if (!active.has(e.pointerId)) return;
      e.preventDefault();
      handlers.current.onMove(toP(e));
    };
    const up = (e: PointerEvent) => {
      if (!active.has(e.pointerId)) return;
      active.delete(e.pointerId);
      handlers.current.onUp(toP(e));
    };
    const ctx = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', ctx);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('contextmenu', ctx);
    };
  }, []);

  return <View ref={ref as never} style={StyleSheet.absoluteFill} />;
}
