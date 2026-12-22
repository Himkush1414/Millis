/**
 * Phones, foldables, tablets and desktops share one layout. On big screens the whole
 * interface is laid out as if the screen were smaller, then enlarged, so nothing looks like a
 * phone app lost in the middle of a tablet. The game stage has its own scaling (layout.ts).
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { uiZoom, type Insets } from './layout';

interface ScreenSize {
  width: number;
  height: number;
  insets: Insets;
}

const Zoomed = createContext<ScreenSize | null>(null);

/** The space to lay out in: the zoomed size inside a Zoom, else the real window. */
export function useScreen(): ScreenSize {
  const zoomed = useContext(Zoomed);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return zoomed ?? { width, height, insets };
}

/** Fills the window (or `height` of it) and lays its children out at phone scale. */
export function Zoom({ children, style, height: tall, pointerEvents }: { children: ReactNode; style?: StyleProp<ViewStyle>; height?: number; pointerEvents?: 'none' | 'box-none' }) {
  const { width, height } = useWindowDimensions();
  const { top, bottom, left, right } = useSafeAreaInsets();
  const k = uiZoom(width, height);
  const size = useMemo(
    () => ({ width: width / k, height: height / k, insets: { top: top / k, bottom: bottom / k, left: left / k, right: right / k } }),
    [width, height, top, bottom, left, right, k],
  );
  return (
    <Zoomed.Provider value={size}>
      <View pointerEvents={pointerEvents} style={[{ position: 'absolute', left: 0, top: 0, width: size.width, height: (tall ?? height) / k, transformOrigin: 'top left', transform: [{ scale: k }] }, style]}>{children}</View>
    </Zoomed.Provider>
  );
}
