/**
 * A character's line: a cream caption with ink text and the speaker's name on a coloured
 * tab. Light on purpose, so a voice never looks like a menu card. The text types out
 * quickly with the character's blips; tap to show it all at once.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '@/anim/motion';
import { Audio } from '@/audio';
import type { CastId } from '@/engine/progress';
import { fonts, palette } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { CAST } from './cast';

const TYPE_MS = 18;

export function SpeechBubble({ speaker, text, onDone, voice = true, align = 'left' }: { speaker: CastId; text: string; onDone?: () => void; voice?: boolean; align?: 'left' | 'center' }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(reduce ? text.length : 0);
  const done = useRef(false);
  const member = CAST[speaker];

  useEffect(() => {
    done.current = false;
    if (reduce) {
      setShown(text.length);
      return;
    }
    setShown(0);
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setShown(i);
      if (voice && i % 4 === 1 && text[i - 1] && /\S/.test(text[i - 1] as string)) {
        Audio.play(`voice_${speaker}_${((i * 7) % 4) as 0 | 1 | 2 | 3}`, 0.7);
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
  }, [text, speaker, voice, reduce]);

  return (
    <Pressable
      accessibilityRole="text"
      accessibilityLabel={`${member.name}: ${text}`}
      onPress={() => setShown(text.length)}
      style={[styles.wrap, align === 'center' && { alignSelf: 'center' }]}
    >
      <View style={styles.plate}>
        {/* the full text, invisible, reserves the final size so nothing jumps */}
        <AppText style={[styles.text, { opacity: 0 }]}>{text}</AppText>
        <AppText style={[styles.text, styles.over]} color={palette.ink}>{text.slice(0, shown)}</AppText>
      </View>
      <View style={[styles.tag, { backgroundColor: member.colors.glow }]}>
        <AppText style={styles.tagText} color={palette.ink}>{member.name}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 440, paddingTop: 13 },
  plate: { paddingTop: 20, paddingBottom: 13, paddingHorizontal: 16, borderRadius: 20, borderBottomWidth: 5, borderColor: '#D9C48E', backgroundColor: '#FFF6DD' },
  text: { fontFamily: fonts.bodyBold, fontSize: 17, lineHeight: 23, letterSpacing: 0.25 },
  over: { position: 'absolute', left: 16, right: 16, top: 20 },
  tag: { position: 'absolute', left: 14, top: 0, height: 27, paddingHorizontal: 11, borderRadius: 10, borderWidth: 2.5, borderColor: palette.ink, justifyContent: 'center' },
  tagText: { fontFamily: fonts.display, fontSize: 12, lineHeight: 16 },
});
