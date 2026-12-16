/** Standard screen chrome: tier background, safe area, back header, centered column. */
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tierFor } from '@/engine/tiers';
import { contentWidth } from '@/stage/layout';
import { useSave } from '@/store/store';
import { palette, tierThemes } from '@/theme/tokens';
import { Background } from './Background';
import { IconButton } from './Button';
import { AppText } from './Text';
import { TierThemeContext } from './ThemeContext';

export function Screen({ title, subtitle, children, right, scroll = true, wide }: { title: string; subtitle?: string; children: ReactNode; right?: ReactNode; scroll?: boolean; wide?: boolean }) {
  const highest = useSave((s) => s.progress.highestReached);
  const theme = tierThemes[tierFor(highest).id];
  const { width } = useWindowDimensions();
  const cw = wide ? Math.min(width - 32, 880) : contentWidth(width);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/menu'));
  const body = <View style={{ width: cw, alignSelf: 'center', gap: 14, paddingBottom: 32 }}>{children}</View>;
  return (
    <TierThemeContext.Provider value={theme}>
      <View style={{ flex: 1, backgroundColor: palette.ink }}>
        <Background theme={theme} intensity={0.5} />
        <SafeAreaView style={{ flex: 1 }}>
          <Animated.View entering={FadeInDown.duration(350)} style={[styles.header, { width: cw }]}>
            <IconButton icon="back" label="Back" onPress={back} sound="ui_back" />
            <View style={{ flex: 1 }}>
              <AppText variant="title">{title}</AppText>
              {subtitle ? <AppText variant="caption" color={palette.textDim}>{subtitle}</AppText> : null}
            </View>
            {right}
          </Animated.View>
          {scroll ? <ScrollView contentContainerStyle={{ paddingTop: 8 }} showsVerticalScrollIndicator={false}>{body}</ScrollView> : body}
        </SafeAreaView>
      </View>
    </TierThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'center', paddingVertical: 10 },
});
