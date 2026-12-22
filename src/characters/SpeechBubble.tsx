/**
 * A character's line on a dialogue plate (no tail, so never a chat bubble): a solid name
 * tag in the speaker's colour sits on the plate's top edge, the line below. The text types out quickly
 * with the character's voice blips; tap to show it all at once.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Audio, type SoundName } from '@/audio';
import type { CastId } from '@/engine/progress';
import { fonts, palette, withAlpha } from '@/theme/tokens';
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
    <Pressable
      accessibilityRole="text"
      accessibilityLabel={`${member.name}: ${text}`}
      onPress={() => setShown(text.length)}
      style={[styles.wrap, align === 'center' && { alignSelf: 'center' }]}
    >
      <View style={[styles.plate, { borderColor: withAlpha(member.colors.glow, 0.32) }, compact && styles.plateCompact]}>
        <View style={styles.sheen} />
        <View>
          {/* the full text, invisible, reserves the final size so nothing jumps */}
          <AppText style={{ opacity: 0, fontFamily: fonts.bodySemi, fontSize: size, lineHeight: lh }}>{text}</AppText>
          <AppText style={[StyleSheet.absoluteFill, { fontFamily: fonts.bodySemi, fontSize: size, lineHeight: lh }]} color={palette.text}>
            {text.slice(0, shown)}
          </AppText>
        </View>
      </View>
      <View style={[styles.tag, { backgroundColor: member.colors.glow }]}>
        <AppText style={styles.tagText} color={palette.ink}>
          {member.name.toUpperCase()}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 440, paddingTop: 11 },
  plate: {
    paddingTop: 20, paddingBottom: 14, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1,
    backgroundColor: 'rgba(14,16,30,0.94)', overflow: 'hidden',
  },
  plateCompact: { paddingTop: 18, paddingBottom: 11, paddingHorizontal: 13 },
  sheen: { position: 'absolute', left: 0, right: 0, top: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  tag: { position: 'absolute', left: 14, top: 0, height: 22, paddingHorizontal: 10, borderRadius: 7, justifyContent: 'center' },
  tagText: { fontFamily: fonts.display, fontSize: 11, lineHeight: 14, letterSpacing: 1.6 },
});
