import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BrandMark } from '../components/BrandLogo';
import { Button } from '../components/UI';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

interface SlideItem {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}

const SLIDES: SlideItem[] = [
  {
    key: 'timeline',
    icon: 'git-branch-outline',
    title: 'Your career journey is more than a timeline.',
    body: 'Organize pauses honestly alongside the rest of your story, at your own pace and with zero pressure.',
  },
  {
    key: 'clarity',
    icon: 'sparkles-outline',
    title: 'Explain your career break with clarity and confidence.',
    body: 'Shape clear, grounded wording for resumes, applications, and spoken answers built only from details you choose to provide.',
  },
  {
    key: 'privacy',
    icon: 'shield-checkmark-outline',
    title: 'Prepare for interviews without oversharing.',
    body: 'Practice calm, matter-of-fact answers that protect your privacy and keep the focus on what is next.',
  },
];

export function OnboardingScreen({ navigation }: Props) {
  const { completeOnboarding, isAuthenticated } = useApp();
  const listRef = useRef<FlatList<SlideItem>>(null);
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const width = Dimensions.get('window').width;

  const finishOnboarding = async () => {
    setError(null);
    setSaving(true);
    try {
      await completeOnboarding();
      if (isAuthenticated) {
        navigation.replace('MainTabs');
      } else {
        navigation.replace('Auth');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding progress.');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = () => {
    if (index < SLIDES.length - 1) {
      const next = index + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setIndex(next);
    } else {
      void finishOnboarding();
    }
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIdx = Math.round(e.nativeEvent.contentOffset.x / width);
    setIndex(Math.max(0, Math.min(SLIDES.length - 1, nextIdx)));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <BrandMark size={36} variant="tile" />
        {index < SLIDES.length - 1 ? (
          <Button
            label="Skip"
            variant="ghost"
            size="sm"
            onPress={() => void finishOnboarding()}
            loading={saving}
          />
        ) : (
          <View style={{ width: 64 }} />
        )}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        getItemLayout={(_, idx) => ({ length: width, offset: width * idx, index: idx })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.iconCard}>
              <Ionicons name={item.icon} size={46} color={colors.primary} />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.dots} accessible accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <View
              key={s.key}
              style={[styles.dot, i === index && styles.dotActive]}
            />
          ))}
        </View>
        <Button
          label={index === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          size="lg"
          onPress={handleNext}
          loading={saving}
          icon={index === SLIDES.length - 1 ? 'arrow-forward' : undefined}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxxl,
    gap: spacing.xl,
  },
  iconCard: {
    width: 108,
    height: 108,
    borderRadius: radii.xxl,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: 'center',
    maxWidth: 340,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 340,
  },
  footer: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.xs,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  error: { ...typography.bodySmall, color: colors.danger, textAlign: 'center' },
});
