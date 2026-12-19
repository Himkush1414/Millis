/** Pressable with spring feedback, UI sound and haptics. Min 48dp touch target. */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, withSpring } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio, type SoundName } from '@/audio';
import { haptic } from '@/audio/haptics';
import { fonts, motion, palette, radius, TOUCH_MIN, withAlpha } from '@/theme/tokens';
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

const HEIGHT: Record<Size, number> = { lg: 68, md: 54, sm: TOUCH_MIN };

export function Button({ label, sublabel, icon, onPress, variant = 'primary', size = 'md', disabled, sound = 'ui_tap', style, accessibilityLabel, children, color, testID }: ButtonProps) {
  const theme = useTierTheme();
  const accent = color ?? (variant === 'gold' ? '#FFC857' : theme.primary);
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const h = HEIGHT[size];
  const filled = variant === 'primary' || variant === 'gold';
  const fg = filled ? (variant === 'gold' ? '#2A1C00' : theme.onPrimary) : palette.text;

  return (
    <Animated.View style={[anim, disabled && { opacity: 0.45 }, style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        hitSlop={6}
        onPressIn={() => {
          s.value = withSpring(0.94, motion.springPop);
          Audio.unlock();
        }}
        onPressOut={() => {
          s.value = withSpring(1, motion.spring);
        }}
        onPress={() => {
          if (sound) Audio.play(sound);
          haptic('select');
          onPress?.();
        }}
        style={[
          styles.base,
          { minHeight: h, borderRadius: size === 'sm' ? radius.md : radius.lg, paddingHorizontal: size === 'lg' ? 28 : 18 },
          filled && { shadowColor: accent, shadowOpacity: 0.6, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
          variant === 'secondary' && { backgroundColor: palette.glass, borderWidth: 1, borderColor: withAlpha(accent, 0.4) },
        ]}
      >
        {filled ? (
          <LinearGradient
            colors={variant === 'gold' ? ['#FFE29A', '#FFC857', '#F59E2B'] : [theme.tertiary, theme.primary, theme.secondary]}
            locations={[0, 0.45, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: size === 'sm' ? radius.md : radius.lg }]}
          />
        ) : null}
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={size === 'lg' ? 26 : 20} color={variant === 'ghost' ? accent : fg} /> : null}
          {label ? (
            <View style={{ alignItems: icon ? 'flex-start' : 'center' }}>
              <AppText
                variant={size === 'lg' ? 'title' : 'heading'}
                color={variant === 'ghost' ? accent : fg}
                style={{ fontFamily: size === 'lg' ? fonts.display : fonts.bodyBold, fontSize: size === 'lg' ? 22 : size === 'md' ? 16 : 14, letterSpacing: size === 'lg' ? 1.5 : 0.3 }}
              >
                {label}
              </AppText>
              {sublabel ? (
                <AppText variant="caption" color={withAlpha(fg === palette.text ? '#FFFFFF' : fg, 0.75)}>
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
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={anim}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={8}
        onPressIn={() => {
          s.value = withSpring(0.88, motion.springPop);
          Audio.unlock();
        }}
        onPressOut={() => {
          s.value = withSpring(1, motion.spring);
        }}
        onPress={() => {
          if (sound) Audio.play(sound);
          haptic('select');
          onPress();
        }}
        style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.glass, borderWidth: 1, borderColor: palette.stroke }}
      >
        <Icon name={icon} size={size * 0.46} color={color} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { justifyContent: 'center', alignItems: 'center', overflow: 'visible' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
