/** The Cast: everyone you've met, their story, and a peek at each expression. */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { Audio, type SoundName } from '@/audio';
import { CAST, CAST_ORDER, type Expression } from '@/characters/cast';
import { Character } from '@/characters/Character';
import { DIALOGUE } from '@/characters/dialogue';
import { SpeechBubble } from '@/characters/SpeechBubble';
import type { CastId } from '@/engine/progress';
import { markCastSeen } from '@/store/actions';
import { useSave } from '@/store/store';
import { palette, radius, withAlpha } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const EXPRESSIONS: Expression[] = ['idle', 'cheer', 'wow', 'hype', 'sad', 'determined'];

export default function CastScreen() {
  const unlocked = useSave((s) => s.progress.unlockedCast);
  const seen = useSave((s) => s.seenCast);
  const [selected, setSelected] = useState<CastId>('milli');
  const [expr, setExpr] = useState<Expression>('cheer');
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    markCastSeen(unlocked);
  }, [unlocked]);

  const member = CAST[selected];
  const lines = Object.values(DIALOGUE[selected]).flatMap((l) => l ?? []);
  const line = lines[lineIdx % Math.max(1, lines.length)];

  return (
    <Screen title="Cast" subtitle={`${unlocked.length} of ${CAST_ORDER.length} met`}>
      <Glass strong tint={member.colors.glow} style={{ alignItems: 'center', gap: 10 }}>
        <Animated.View key={selected} entering={FadeIn.duration(300)} style={{ alignItems: 'center' }}>
          <Character id={selected} expression={expr} size={170} />
        </Animated.View>
        <AppText variant="display" align="center" glow={member.colors.glow}>{member.name}</AppText>
        <AppText variant="label" color={member.colors.glow}>{member.title}</AppText>
        <AppText variant="body" color={palette.textDim} align="center">{member.bio}</AppText>
        <View style={styles.exprRow}>
          {EXPRESSIONS.map((e) => (
            <Pressable key={e} accessibilityRole="button" accessibilityLabel={`Show ${e}`} onPress={() => { setExpr(e); Audio.play(`voice_${selected}_${EXPRESSIONS.indexOf(e) % 4}` as SoundName); }} style={[styles.exprChip, e === expr && { borderColor: member.colors.glow, backgroundColor: withAlpha(member.colors.glow, 0.15) }]}>
              <AppText variant="micro" color={e === expr ? member.colors.glow : palette.textDim}>{e.toUpperCase()}</AppText>
            </Pressable>
          ))}
        </View>
        {line ? <SpeechBubble key={`${selected}${lineIdx}`} speaker={selected} text={line.text.replace(/\{\w+\}/g, '…')} tail="top" /> : null}
        <Button label="Say something" icon="sparkle" variant="secondary" size="sm" onPress={() => setLineIdx((i) => i + 1)} sound={null} />
      </Glass>

      <View style={styles.grid}>
        {CAST_ORDER.map((id, i) => {
          const isUnlocked = unlocked.includes(id);
          const isNew = isUnlocked && !seen.includes(id);
          const c = CAST[id];
          return (
            <Animated.View key={id} entering={FadeInUp.delay(i * 40)} style={{ width: '31%', flexGrow: 1 }}>
              <Pressable
                disabled={!isUnlocked}
                accessibilityRole="button"
                accessibilityLabel={isUnlocked ? c.name : `Locked. ${c.unlockHint}`}
                onPress={() => { setSelected(id); setExpr('cheer'); setLineIdx(0); Audio.play('ui_tap'); }}
                style={[styles.card, { borderColor: id === selected ? c.colors.glow : palette.stroke }]}
              >
                <Character id={id} size={72} still silhouette={!isUnlocked} expression="idle" />
                <AppText variant="caption" align="center" color={isUnlocked ? palette.text : palette.textMute}>{isUnlocked ? c.name : '???'}</AppText>
                {!isUnlocked ? <AppText variant="micro" align="center" color={palette.textMute}>{c.unlockHint}</AppText> : null}
                {isNew ? <View style={[styles.newBadge, { backgroundColor: c.colors.glow }]}><AppText variant="micro" color={palette.ink}>NEW</AppText></View> : null}
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  exprRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  exprChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: palette.stroke, minHeight: 32, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { alignItems: 'center', padding: 10, borderRadius: radius.md, borderWidth: 1.5, backgroundColor: 'rgba(10,12,24,0.6)', gap: 4, minHeight: 130 },
  newBadge: { position: 'absolute', top: 6, right: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill },
});
