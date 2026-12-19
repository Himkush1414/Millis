/**
 * A character's line, set as a caption rather than a chat bubble: a thin accent bar in the
 * speaker's colour, their name in small caps, then the line. The text types out quickly
 * with the character's voice blips; tap to show it all at once.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Audio, type SoundName } from '@/audio';
import type { CastId } from '@/engine/progress';
import { fonts, palette } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { CAST } from './cast';

const TYPE_MS = 18;

export function SpeechBubble({ speaker, text, onDone, compact, voice = true, align = 'left' }: {
  speaker: CastId; text: string; onDone?: () => void; compact?: boolean; voice?: boolean; align?: 'left' | 'center';
  /** @deprecated captions have no tail; kept so old call sites compile. */
  tail?: 'left' | 'top' | 'none';
}) {
  const [shown, setShown] = useState(0);
  const done = useRef(false);
  const member = CAST[speaker];

  useEffect(() => {
    setShown(0);
    done.current = false;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setShown(i);
      if (voice && i % 4 === 1 && text[i - 1] && /\S/.test(text[i - 1] as string)) {
        Audio.play(`voice_${member.voice}_${(i * 7) % 4}` as SoundName, 0.45);
      }
      if (i >= text.length) {
        clearInterval(timer);
        if (!done.current) {
          done.current = true;
          onDone?.();
        }
      }
    }, TYPE_MS);
    return () => clearInterval(timer);
    // onDone intentionally excluded: a new callback must not restart the text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speaker, voice]);

  const size = compact ? 15 : 17;
  const lh = compact ? 21 : 24;
  return (
    <Pressable accessibilityRole="text" accessibilityLabel={`${member.name}: ${text}`} onPress={() => setShown(text.length)} style={[styles.row, align === 'center' && { alignSelf: 'center' }]}>
      <View style={[styles.bar, { backgroundColor: member.colors.glow }]} />
      <View style={{ flexShrink: 1 }}>
        <AppText variant="label" color={member.colors.glow} style={{ marginBottom: 4 }}>
          {member.name}
        </AppText>
        <View>
          {/* the full text, invisible, reserves the final size so nothing jumps */}
          <AppText style={{ opacity: 0, fontFamily: fonts.bodySemi, fontSize: size, lineHeight: lh }}>{text}</AppText>
          <AppText style={[StyleSheet.absoluteFill, { fontFamily: fonts.bodySemi, fontSize: size, lineHeight: lh }]} color={palette.text}>
            {text.slice(0, shown)}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, maxWidth: 420 },
  bar: { width: 3, borderRadius: 2, alignSelf: 'stretch' },
});
