/** The cast: one on stage, all four below. Tap whoever is on stage to hear another line. */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Appear } from '@/anim/motion';
import { Audio } from '@/audio';
import { CAST, CAST_ORDER } from '@/characters/cast';
import { Character, Portrait } from '@/characters/Character';
import { DIALOGUE } from '@/characters/dialogue';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { CAST_UNLOCK_LEVEL, type CastId } from '@/engine/progress';
import { useScreen } from '@/stage/zoom';
import { markCastSeen } from '@/store/actions';
import { useSave } from '@/store/store';
import { EDGE, fonts, mix, palette } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

export default function CastScreen() {
  return (
    <Screen title="Cast" fill>
      <Company />
    </Screen>
  );
}

function Company() {
  const unlocked = useSave((s) => s.progress.unlockedCast);
  const seen = useSave((s) => s.seenCast);
  const [fresh] = useState(() => unlocked.filter((id) => !seen.includes(id)));
  const [selected, setSelected] = useState<CastId>('milli');
  const [n, setN] = useState(0);
  const { height, width } = useScreen();

  useEffect(() => {
    markCastSeen(unlocked);
  }, [unlocked]);

  const member = CAST[selected];
  const open = unlocked.includes(selected);
  const lines = Object.values(DIALOGUE[selected]).flatMap((l) => l ?? []).filter((l) => !/\{\w+\}/.test(l.text));
  const line = lines[n % Math.max(1, lines.length)];
  const size = Math.min(width * 1.12, height * (height < 700 ? 0.42 : 0.53), 560);

  return (
    <>
      <Appear key={selected} style={{ alignItems: 'center', flexGrow: 1, justifyContent: 'flex-end' }}>
        <Pressable
          disabled={!open}
          accessibilityRole="button"
          accessibilityLabel={open ? `${member.name}. Tap for another line` : member.unlockHint}
          onPress={() => {
            setN((i) => i + 1);
            Audio.play(`voice_${selected}_${(n % 2) as 0 | 1}`, 0.8);
          }}
        >
          <Character id={selected} expression={line?.expression ?? 'idle'} size={size} silhouette={!open} />
        </Pressable>
        <View style={{ minHeight: 76, marginTop: -size * 0.13 }}>
          {open && line ? (
            <SpeechBubble key={`${selected}${n}`} speaker={selected} text={line.text} voice={false} align="center" />
          ) : (
            <AppText variant="title" sign align="center">{member.unlockHint}</AppText>
          )}
        </View>
      </Appear>

      <Card style={{ gap: 4, paddingVertical: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <AppText variant="title">{open ? member.name : 'Someone new'}</AppText>
          <AppText variant="heading" color={mix(member.colors.glow, '#FFFFFF', 0.25)}>{open ? member.title : `Level ${CAST_UNLOCK_LEVEL[selected]}`}</AppText>
        </View>
        <AppText variant="body">{open ? member.bio : 'Keep climbing and you will meet.'}</AppText>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {CAST_ORDER.map((id) => {
          const isOpen = unlocked.includes(id);
          const active = id === selected;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={isOpen ? CAST[id].name : `Locked. ${CAST[id].unlockHint}`}
              onPress={() => {
                setSelected(id);
                setN(0);
                Audio.play('ui_tap');
              }}
              style={[styles.pick, active && { backgroundColor: palette.surfaceHi, borderColor: CAST[id].colors.glow }]}
            >
              <Portrait id={id} size={60} silhouette={!isOpen} ring={active ? CAST[id].colors.glow : undefined} />
              {isOpen ? (
                <AppText variant="small" style={{ fontFamily: fonts.bodyBold }}>{CAST[id].name}</AppText>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="lock" size={13} color={palette.textDim} />
                  <AppText variant="small" color={palette.textDim}>{CAST_UNLOCK_LEVEL[id]}</AppText>
                </View>
              )}
              {fresh.includes(id) ? (
                <View style={styles.isNew}>
                  <AppText variant="caption" color="#3B2500">New</AppText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  pick: { flex: 1, alignItems: 'center', gap: 4, paddingTop: 10, paddingBottom: 8, borderRadius: 18, borderWidth: 1.5, borderColor: EDGE.panel, backgroundColor: palette.surface },
  isNew: { position: 'absolute', top: -8, right: -4, paddingHorizontal: 8, borderRadius: 9, backgroundColor: palette.gold },
});
