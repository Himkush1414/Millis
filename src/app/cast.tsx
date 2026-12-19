/** The Cast: four characters. Tap the one on stage to hear another line. */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Appear } from '@/anim/motion';
import { Audio, type SoundName } from '@/audio';
import { CAST, CAST_ORDER, type Expression } from '@/characters/cast';
import { Character } from '@/characters/Character';
import { DIALOGUE } from '@/characters/dialogue';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { CAST_UNLOCK_LEVEL, type CastId } from '@/engine/progress';
import { markCastSeen } from '@/store/actions';
import { useSave } from '@/store/store';
import { fonts, palette, radius, withAlpha } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

export default function CastScreen() {
  const unlocked = useSave((s) => s.progress.unlockedCast);
  const seen = useSave((s) => s.seenCast);
  const [selected, setSelected] = useState<CastId>('milli');
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    markCastSeen(unlocked);
  }, [unlocked]);

  const member = CAST[selected];
  const lines = Object.values(DIALOGUE[selected]).flatMap((l) => l ?? []).filter((l) => !/\{\w+\}/.test(l.text));
  const line = lines[lineIdx % Math.max(1, lines.length)];
  const expression: Expression = line?.expression ?? 'idle';

  return (
    <Screen title="Cast" subtitle={`${unlocked.length} of ${CAST_ORDER.length} met`}>
      <Appear key={selected}>
        <Glass strong style={{ alignItems: 'center', gap: 14, paddingVertical: 28 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${member.name}. Tap for another line`}
            onPress={() => {
              setLineIdx((i) => i + 1);
              Audio.play(`voice_${member.voice}_${lineIdx % 4}` as SoundName, 0.6);
            }}
          >
            <Character id={selected} expression={expression} size={160} />
          </Pressable>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <AppText variant="display">{member.name}</AppText>
            <AppText variant="label" color={member.colors.glow}>{member.title}</AppText>
          </View>
          <AppText variant="body" color={palette.textDim} align="center" style={{ maxWidth: 360 }}>{member.bio}</AppText>
          {line ? (
            <View style={{ marginTop: 4 }}>
              <SpeechBubble key={`${selected}${lineIdx}`} speaker={selected} text={line.text} voice={false} />
            </View>
          ) : null}
        </Glass>
      </Appear>

      <View style={styles.grid}>
        {CAST_ORDER.map((id) => {
          const isUnlocked = unlocked.includes(id);
          const isNew = isUnlocked && !seen.includes(id);
          const c = CAST[id];
          const active = id === selected;
          return (
            <Pressable
              key={id}
              disabled={!isUnlocked}
              accessibilityRole="button"
              accessibilityLabel={isUnlocked ? c.name : `Locked. ${c.unlockHint}`}
              onPress={() => {
                setSelected(id);
                setLineIdx(0);
                Audio.play('ui_tap');
              }}
              style={[styles.card, active && { borderColor: withAlpha(c.colors.glow, 0.7), backgroundColor: withAlpha(c.colors.glow, 0.08) }]}
            >
              <Character id={id} size={56} still silhouette={!isUnlocked} expression="idle" />
              <AppText variant="small" align="center" style={{ fontFamily: fonts.bodyBold }} color={isUnlocked ? palette.text : palette.textMute} numberOfLines={1}>
                {isUnlocked ? c.name : `Level ${CAST_UNLOCK_LEVEL[id]}`}
              </AppText>
              {isNew ? <View style={[styles.dot, { backgroundColor: c.colors.glow }]} accessibilityLabel="New" /> : null}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: 8 },
  card: {
    flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 4,
    borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', backgroundColor: 'rgba(17,19,32,0.7)',
  },
  dot: { width: 8, height: 8, borderRadius: 4, position: 'absolute', top: 10, right: 10 },
});
