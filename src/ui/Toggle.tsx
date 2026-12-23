/** The one switch in the app. On/off is shown by position and a tick, not only by colour. */
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useSharedValue, withTiming } from 'react-native-reanimated';
import { easeOut, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { palette } from '@/theme/tokens';
import { Icon } from './Icon';
import { AppText } from './Text';

const W = 62;
const H = 36;
const KNOB = 28;
const TRAVEL = W - KNOB - 8;

export function Toggle({ label, desc, value, onChange }: { label: string; desc?: string; value: boolean; onChange: (v: boolean) => void }) {
  const p = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(value ? 1 : 0, { duration: MOTION.quickMs, easing: easeOut });
  }, [p, value]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * TRAVEL }] }));
  const on = useAnimatedStyle(() => ({ opacity: p.value }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        onChange(!value);
        Audio.play('ui_toggle');
        haptic('tap');
      }}
      style={styles.row}
    >
      <View style={{ flex: 1 }}>
        <AppText variant="heading">{label}</AppText>
        {desc ? <AppText variant="small" color={palette.textDim}>{desc}</AppText> : null}
      </View>
      <View style={styles.track}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.on, on]} />
        <Animated.View style={[styles.knob, knob]}>{value ? <Icon name="check" size={16} color="#0E7A4B" strokeWidth={4} /> : null}</Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52 },
  track: { width: W, height: H, borderRadius: H / 2, backgroundColor: palette.lip, justifyContent: 'center', paddingHorizontal: 4, overflow: 'hidden' },
  on: { backgroundColor: '#2FD285' },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
});
