/**
 * Buttons: a clean face lit from above, with a fine edge under it. A finger settles it to 97.5%
 * and dims it in 80 ms, letting go returns it in 160. No spring, no glow. Scaling moves nothing
 * around it. Minimum touch target 48 dp; primary actions are 64 dp tall.
 */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { ease, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio, type SoundName } from '@/audio';
import { haptic } from '@/audio/haptics';
import { EDGE, fonts, LIP, mix, palette, TOUCH_MIN, withAlpha } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { AppText } from './Text';
import { useTierTheme } from './ThemeContext';

type Variant = 'primary' | 'secondary' | 'ghost' | 'gold' | 'danger';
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
  /** Icon above the label (menu tiles). */
  stacked?: boolean;
}

const HEIGHT: Record<Size, number> = { lg: 64, md: 54, sm: TOUCH_MIN - LIP.sm };
const RADIUS: Record<Size, number> = { lg: 18, md: 15, sm: 14 };

interface MouldProps {
  face: string;
  lip: number;
  r: number;
  h: number;
  children: ReactNode;
  onPress: () => void;
  sound: SoundName | null;
  disabled?: boolean;
  label?: string;
  testID?: string;
  width?: number;
  flat?: boolean;
  grow?: boolean;
}

/** The pressable shape shared by every button. */
function Mould({ face, lip, r, h, children, onPress, sound, disabled, label, testID, width, flat, grow }: MouldProps) {
  const p = useSharedValue(0);
  const give = useReduceMotion() ? 0 : 0.025;
  const settle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - give * p.value }] }));
  const dim = useAnimatedStyle(() => ({ opacity: 0.2 * p.value }));
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={6}
      onPressIn={() => {
        p.value = withTiming(1, { duration: MOTION.press.downMs, easing: ease.enter });
        Audio.unlock();
      }}
      onPressOut={() => {
        p.value = withTiming(0, { duration: MOTION.press.upMs, easing: ease.enter });
      }}
      onPress={() => {
        if (sound) Audio.play(sound);
        haptic('tap');
        onPress();
      }}
      style={[{ paddingBottom: lip, width }, grow && { flexGrow: 1 }]}
    >
      <Animated.View style={[{ flexGrow: 1 }, settle]}>
        {flat ? null : <View style={[styles.lip, { bottom: -lip, borderRadius: r, backgroundColor: mix(face, palette.ink, 0.6) }]} />}
        <View style={[styles.face, { minHeight: h, borderRadius: r }, grow && { flexGrow: 1 }]}>
          {flat ? null : <LinearGradient colors={[mix(face, '#FFFFFF', 0.1), mix(face, palette.ink, 0.1)]} style={[StyleSheet.absoluteFill, { borderRadius: r, borderWidth: 1, borderColor: EDGE.top }]} />}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, backgroundColor: palette.ink }, dim]} />
          <View>{children}</View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

export function Button({ label, sublabel, icon, onPress, variant = 'primary', size = 'md', disabled, sound = 'ui_tap', style, accessibilityLabel, children, color, testID, stacked }: ButtonProps) {
  const theme = useTierTheme();
  const face = color && variant !== 'ghost' ? color : variant === 'gold' ? palette.gold : variant === 'danger' ? palette.bad : variant === 'primary' ? theme.primary : palette.surfaceHi;
  const fg = variant === 'gold' ? '#3B2500' : variant === 'primary' ? theme.onPrimary : variant === 'ghost' ? color ?? palette.text : palette.text;
  return (
    <View style={[disabled && { opacity: 0.45 }, style]}>
      <Mould
        testID={testID}
        face={face}
        flat={variant === 'ghost'}
        lip={LIP[size]}
        r={RADIUS[size]}
        h={HEIGHT[size]}
        label={accessibilityLabel ?? (sublabel ? `${label}. ${sublabel}` : label)}
        disabled={disabled}
        sound={sound}
        onPress={() => onPress?.()}
        grow
      >
        <View style={[styles.row, stacked && styles.stack, { paddingHorizontal: stacked ? 6 : size === 'lg' ? 22 : 16 }]}>
          {icon ? <Icon name={icon} size={size === 'lg' ? 26 : stacked ? 24 : 20} color={fg} /> : null}
          {label ? (
            <View style={{ alignItems: icon && !stacked ? 'flex-start' : 'center', flexShrink: 1 }}>
              <AppText color={fg} numberOfLines={1} style={LABEL[stacked ? 'stack' : size]}>{label}</AppText>
              {sublabel ? (
                <AppText variant="small" color={withAlpha(fg, 0.78)} numberOfLines={1} style={{ fontFamily: fonts.bodySemi, lineHeight: 18 }}>
                  {sublabel}
                </AppText>
              ) : null}
            </View>
          ) : null}
          {children}
        </View>
      </Mould>
    </View>
  );
}

const LABEL = {
  lg: { fontFamily: fonts.displaySemi, fontSize: 18, lineHeight: 25 },
  md: { fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 22 },
  sm: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20 },
  stack: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 18 },
} as const;

/** Square icon-only button (pause, back, settings). */
export function IconButton({ icon, onPress, label, size = 48, color = palette.text, sound = 'ui_tap', face = palette.surfaceHi }: { icon: IconName; onPress: () => void; label: string; size?: number; color?: string; sound?: SoundName | null; face?: string }) {
  return (
    <Mould face={face} lip={LIP.sm} r={Math.round(size * 0.3)} h={size - LIP.sm} width={size} label={label} onPress={onPress} sound={sound}>
      <Icon name={icon} size={size * 0.46} color={color} />
    </Mould>
  );
}

const styles = StyleSheet.create({
  lip: { position: 'absolute', left: 0, right: 0, top: 8 },
  face: { justifyContent: 'center', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  stack: { flexDirection: 'column', gap: 3 },
});
