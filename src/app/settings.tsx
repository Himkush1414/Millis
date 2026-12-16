/** Settings: audio, haptics, accessibility, data. */
import Constants from 'expo-constants';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Audio } from '@/audio';
import { updateSettings } from '@/store/actions';
import { resetProgress, useSave } from '@/store/store';
import type { Settings } from '@/engine/save';
import { palette, radius, withAlpha } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { useTierTheme } from '@/ui/ThemeContext';

/** A segmented 0–100% volume control: large touch targets, works with mouse and touch. */
function Volume({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const theme = useTierTheme();
  const steps = 10;
  const level = Math.round(value * steps);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="heading">{label}</AppText>
        <AppText variant="mono" color={palette.textDim}>{Math.round(value * 100)}%</AppText>
      </View>
      <View style={styles.segRow} accessibilityRole="adjustable" accessibilityLabel={`${label} ${Math.round(value * 100)} percent`}>
        {Array.from({ length: steps + 1 }, (_, i) => (
          <Pressable
            key={i}
            accessibilityLabel={`${label} ${i * 10}%`}
            hitSlop={{ top: 10, bottom: 10 }}
            onPress={() => {
              onChange(i / steps);
              setTimeout(() => Audio.play('ui_toggle'), 30);
            }}
            style={[styles.seg, { height: 14 + i * 2.2, backgroundColor: i <= level && i > 0 ? theme.primary : 'rgba(255,255,255,0.1)' }]}
          />
        ))}
      </View>
    </View>
  );
}

function Toggle({ label, desc, k }: { label: string; desc: string; k: keyof Settings }) {
  const theme = useTierTheme();
  const value = useSave((s) => s.settings[k]) as boolean;
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <AppText variant="heading">{label}</AppText>
        <AppText variant="small" color={palette.textDim}>{desc}</AppText>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={(v) => {
          updateSettings({ [k]: v } as Partial<Settings>);
          Audio.play('ui_toggle');
        }}
        trackColor={{ true: theme.primary, false: '#2A2E48' }}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const s = useSave((x) => x.settings);
  const [confirm, setConfirm] = useState(false);
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <Screen title="Settings">
      <Glass style={{ gap: 18 }}>
        <AppText variant="label" color={palette.textDim}>Sound</AppText>
        <Toggle label="Mute everything" desc="Silences music, effects and voices." k="muted" />
        <Volume label="Master" value={s.masterVolume} onChange={(v) => updateSettings({ masterVolume: v })} />
        <Volume label="Music" value={s.musicVolume} onChange={(v) => updateSettings({ musicVolume: v })} />
        <Volume label="Effects & voices" value={s.sfxVolume} onChange={(v) => updateSettings({ sfxVolume: v })} />
      </Glass>
      <Glass style={{ gap: 18 }}>
        <AppText variant="label" color={palette.textDim}>Feel</AppText>
        <Toggle label="Haptics" desc="Vibration on hits, mistakes and milestones." k="haptics" />
        <Toggle label="Reaction comparisons" desc="Show how your ms compare with typical humans (approximate)." k="showRtComparison" />
      </Glass>
      <Glass style={{ gap: 18 }}>
        <AppText variant="label" color={palette.textDim}>Accessibility</AppText>
        <Toggle label="Reduce flashing" desc="Replaces flashes with soft fades. Recommended if you are sensitive to light." k="reduceFlashing" />
        <Toggle label="Reduce motion" desc="Calmer backgrounds, no screen shake, fewer particles." k="reduceMotion" />
        <Toggle label="Visual sound cues" desc="Sound-based levels (13, 48) also show a visual cue at the same moment." k="visualSoundCues" />
        <AppText variant="caption" color={palette.textMute}>
          Millis never relies on color alone: every good/bad object also has its own shape.
        </AppText>
      </Glass>
      <Glass style={{ gap: 12 }}>
        <AppText variant="label" color={palette.textDim}>Data</AppText>
        <AppText variant="small" color={palette.textDim}>Progress is saved only on this device. There are no accounts and no servers.</AppText>
        {confirm ? (
          <View style={{ gap: 10 }}>
            <AppText variant="small" color={palette.bad}>This erases levels, keys, stats and cast. Settings are kept. Are you sure?</AppText>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Erase" variant="secondary" color={palette.bad} style={{ flex: 1 }} onPress={() => { void resetProgress(); setConfirm(false); }} />
              <Button label="Keep" style={{ flex: 1 }} onPress={() => setConfirm(false)} />
            </View>
          </View>
        ) : (
          <Button label="Reset progress" icon="refresh" variant="secondary" color={palette.bad} onPress={() => setConfirm(true)} />
        )}
      </Glass>
      <View style={[styles.about, { borderColor: withAlpha('#FFFFFF', 0.08) }]}>
        <AppText variant="caption" color={palette.textMute} align="center">
          Millis {version} · All sounds synthesised procedurally · Fonts: Unbounded, Manrope, JetBrains Mono (SIL OFL) · MIT © Himkush1414
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 44 },
  seg: { flex: 1, borderRadius: 4, minWidth: 14 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  about: { borderTopWidth: 1, paddingTop: 14, borderRadius: radius.sm },
});
