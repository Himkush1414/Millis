/** Standard screen chrome: the tier's scenery (dimmed), safe area, back header, one column. */
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Appear } from '@/anim/motion';
import { tierFor } from '@/engine/tiers';
import { contentWidth } from '@/stage/layout';
import { useScreen, Zoom } from '@/stage/zoom';
import { useSave } from '@/store/store';
import { numeral, palette, tierThemes } from '@/theme/tokens';
import { Background } from './Background';
import { IconButton } from './Button';
import { Icon } from './Icon';
import { AppText } from './Text';
import { TierThemeContext } from './ThemeContext';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/menu'));

export function Header({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <IconButton icon="back" label="Back" onPress={goBack} sound="ui_back" />
      <AppText variant="title" sign style={{ flex: 1 }}>{title}</AppText>
      {right}
    </View>
  );
}

/** Key balance, shown the same way everywhere. */
export function KeyCount({ keys }: { keys: number }) {
  return (
    <View style={styles.keys} accessible accessibilityLabel={`${keys} ${keys === 1 ? 'key' : 'keys'}`}>
      <Icon name="key" size={20} color={palette.gold} />
      <AppText style={{ ...numeral, fontSize: 18, lineHeight: 22 }}>{keys}</AppText>
    </View>
  );
}

export function Screen(props: { title: string; children: ReactNode; right?: ReactNode; fill?: boolean }) {
  const highest = useSave((s) => s.progress.highestReached);
  const theme = tierThemes[tierFor(highest).id];
  return (
    <TierThemeContext.Provider value={theme}>
      <View style={{ flex: 1, backgroundColor: palette.ink }}>
        <Background theme={theme} dim={0.45} />
        <Zoom>
          <Column {...props} />
        </Zoom>
      </View>
    </TierThemeContext.Provider>
  );
}

/** `fill`: short content takes the whole height, so nothing ends half way down a tall phone. */
function Column({ title, children, right, fill }: { title: string; children: ReactNode; right?: ReactNode; fill?: boolean }) {
  const { width, insets } = useScreen();
  const cw = contentWidth(width - insets.left - insets.right);
  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
      <View style={{ width: cw, alignSelf: 'center' }}>
        <Header title={title} right={right} />
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: 8, paddingBottom: (fill ? 16 : 32) + insets.bottom }} showsVerticalScrollIndicator={false}>
        <Appear style={{ width: cw, alignSelf: 'center', gap: 16, flexGrow: fill ? 1 : 0 }}>{children}</Appear>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  keys: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(16,12,40,0.62)' },
});
