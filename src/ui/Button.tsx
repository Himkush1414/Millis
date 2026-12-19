/**
 * Buttons. Solid, flat and quiet: the fill colour carries the hierarchy, not glow.
 * Press feedback is a 90 ms ease-out dip to 97% (no spring, no overshoot).
 * Minimum touch target 48 dp; primary actions are 56–64 dp tall.
 */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useSharedValue, withTiming } from 'react-native-reanimated';
import { easeOut, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio, type SoundName } from '@/audio';
import { haptic } from '@/audio/haptics';
import { fonts, palette, radius, TOUCH_MIN, withAlpha } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { AppText } from './Text';
import { useTierTheme } from './ThemeContext';

type Variant = 'primary' | 'secondary' | 'ghost' | 'gold';
type Size = 'lg' | 'md' | 'sm';

export interface ButtonProps {
  label?: string;
  sublabel?: string;
  icon?: IconName;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  sound?: SoundName | null;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children?: ReactNode;
  color?: string;
  testID?: string;
}

const HEIGHT: Record<Size, number> = { lg: 64, md: 56, sm: TOUCH_MIN };

function usePress() {
  const s = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return {
    style,
    down: () => {
      s.value = withTiming(MOTION.press.scale, { duration: MOTION.press.ms, easing: easeOut });
      Audio.unlock();
    },
    up: () => {
      s.value = withTiming(1, { duration: 140, easing: easeOut });
    },
  };
}

export function Button({ label, sublabel, icon, onPress, variant = 'primary', size = 'md', disabled, sound = 'ui_tap', style, accessibilityLabel, children, color, testID }: ButtonProps) {
  const theme = useTierTheme();
  const accent = color ?? (variant === 'gold' ? palette.gold : theme.primary);
  const press = usePress();
  const h = HEIGHT[size];
  const filled = variant === 'primary' || variant === 'gold';
  const fg = filled ? (variant === 'gold' ? '#2A1C00' : theme.onPrimary) : variant === 'ghost' ? accent : palette.text;

  return (
    <Animated.View style={[press.style, disabled && { opacity: 0.4 }, style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        hitSlop={6}
        onPressIn={press.down}
        onPressOut={press.up}
        onPress={() => {
          if (sound) Audio.play(sound);
          haptic('select');
          onPress?.();
        }}
        style={[
          styles.base,
          { minHeight: h, borderRadius: size === 'sm' ? radius.sm + 4 : radius.md + 2, paddingHorizontal: size === 'lg' ? 24 : 18 },
          filled && { backgroundColor: accent },
          variant === 'secondary' && { borderWidth: 1, borderColor: withAlpha('#FFFFFF', 0.16), backgroundColor: withAlpha('#FFFFFF', 0.04) },
        ]}
      >
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={size === 'lg' ? 22 : 18} color={fg} /> : null}
          {label ? (
            <View style={{ alignItems: icon ? 'flex-start' : 'center', flexShrink: 1 }}>
              <AppText
                color={fg}
                numberOfLines={1}
                style={{ fontFamily: size === 'lg' ? fonts.displaySemi : fonts.bodyBold, fontSize: size === 'lg' ? 18 : size === 'md' ? 16 : 14, lineHeight: size === 'lg' ? 24 : 20, letterSpacing: size === 'lg' ? 0.6 : 0.2 }}
              >
                {label}
              </AppText>
              {sublabel ? (
                <AppText variant="caption" color={withAlpha(filled ? fg : '#FFFFFF', filled ? 0.7 : 0.6)} numberOfLines={1}>
                  {sublabel}
                </AppText>
              ) : null}
            </View>
          ) : null}
          {children}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Round icon-only button (pause, back, close). */
export function IconButton({ icon, onPress, label, size = 48, color = palette.text, sound = 'ui_tap' }: { icon: IconName; onPress: () => void; label: string; size?: number; color?: string; sound?: SoundName | null }) {
  const press = usePress();
  return (
    <Animated.View style={press.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={8}
        onPressIn={press.down}
        onPressOut={press.up}
        onPress={() => {
          if (sound) Audio.play(sound);
          haptic('select');
          onPress();
        }}
        style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha('#FFFFFF', 0.06), borderWidth: 1, borderColor: withAlpha('#FFFFFF', 0.08) }}
      >
        <Icon name={icon} size={size * 0.44} color={color} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { justifyContent: 'center', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
