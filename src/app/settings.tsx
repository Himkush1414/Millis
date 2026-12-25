/** Settings: sound, feel, accessibility, data. */
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Audio } from '@/audio';
import type { Settings } from '@/engine/save';
import { updateSettings } from '@/store/actions';
import { resetProgress, useSave, useSaveProblem } from '@/store/store';
import { numeral, palette } from '@/theme/tokens';
import { Button, IconButton } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { Icon, type IconName } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { Toggle } from '@/ui/Toggle';

const STEPS = 10;

/** Volume: minus, ten blocks you can tap, plus. Works with touch, mouse and screen readers. */
function Volume({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const level = Math.round(value * STEPS);
  const set = (n: number) => {
    onChange(Math.max(0, Math.min(STEPS, n)) / STEPS);
    setTimeout(() => Audio.play('ui_toggle'), 30);
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="heading">{label}</AppText>
        <AppText variant="heading" style={{ ...numeral }}>{level * 10}</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <IconButton icon="minus" label={`${label} down`} size={44} sound={null} onPress={() => set(level - 1)} />
        <View style={styles.blocks} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: level * 10 }}>
          {Array.from({ length: STEPS }, (_, i) => (
            <Pressable key={i} accessible={false} onPress={() => set(i + 1)} style={styles.hit}>
              <View style={[styles.block, i < level && { backgroundColor: palette.gold }]} />
            </Pressable>
          ))}
        </View>
        <IconButton icon="plus" label={`${label} up`} size={44} sound={null} onPress={() => set(level + 1)} />
      </View>
    </View>
  );
}

function Group({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name={icon} size={24} color={palette.gold} />
        <AppText variant="title">{title}</AppText>
      </View>
      {children}
    </Card>
  );
}

function Setting({ label, desc, k }: { label: string; desc?: string; k: keyof Settings }) {
  const value = useSave((s) => s.settings[k]) as boolean;
  return <Toggle label={label} desc={desc} value={value} onChange={(v) => updateSettings({ [k]: v } as Partial<Settings>)} />;
}

export default function SettingsScreen() {
  const unsaved = useSaveProblem();
  const s = useSave((x) => x.settings);
  const [asking, setAsking] = useState(false);
  return (
    <Screen title="Settings">
      <Button label="How to play" icon="info" variant="secondary" onPress={() => router.push('/how')} />
      <Group icon="volume" title="Sound">
        <Setting label="Mute everything" k="muted" />
        <Volume label="Overall" value={s.masterVolume} onChange={(v) => updateSettings({ masterVolume: v })} />
        <Volume label="Music" value={s.musicVolume} onChange={(v) => updateSettings({ musicVolume: v })} />
        <Volume label="Effects" value={s.sfxVolume} onChange={(v) => updateSettings({ sfxVolume: v })} />
      </Group>
      <Group icon="vibrate" title="Feel">
        <Setting label="Vibration" desc="A short buzz on hits, misses and milestones." k="haptics" />
        <Setting label="Compare my times" desc="Shows how your average compares with most people. Approximate." k="showRtComparison" />
      </Group>
      <Group icon="eye" title="Comfort">
        <Setting label="Reduce flashing" desc="Soft fades instead of flashes. Turn this on if flashing lights bother you." k="reduceFlashing" />
        <Setting label="Reduce motion" desc="No shaking, sliding or floating." k="reduceMotion" />
        <Setting label="Visual sound cues" desc="Levels 13 and 48 are played by ear. This shows each sound too." k="visualSoundCues" />
      </Group>
      <Group icon="refresh" title="Your data">
        <AppText variant="body" color={palette.textDim}>Everything is saved on this device. No account, no ads, no tracking.</AppText>
        {unsaved ? <AppText variant="body" color="#FF9C8A">Your last changes could not be saved. Free up some storage, then play a level.</AppText> : null}
        <Button label="Privacy" variant="secondary" onPress={() => router.push('/privacy')} />
        <Button label="Erase my progress" variant="secondary" onPress={() => setAsking(true)} />
      </Group>
      <AppText variant="small" sign align="center">Millis {Constants.expoConfig?.version ?? '1.0.0'}</AppText>
      <Dialog
        visible={asking}
        title="Erase everything?"
        body="Your levels, keys, stats and cast will be gone for good. Settings stay as they are."
        keep="Keep my progress"
        act="Erase it"
        onKeep={() => setAsking(false)}
        onAct={() => {
          void resetProgress();
          setAsking(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  blocks: { flex: 1, flexDirection: 'row', height: 44 },
  hit: { flex: 1, justifyContent: 'center', paddingHorizontal: 2 },
  block: { height: 26, borderRadius: 7, backgroundColor: palette.lip },
});
