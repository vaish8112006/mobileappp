import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BrandMark } from '../components/BrandLogo';
import {
  Badge,
  Card,
  EmptyState,
  ScreenContainer,
  SectionHeader,
} from '../components/UI';
import { useApp } from '../state/AppContext';
import { getCategoryDisplayLabel } from '../features/categories/categories';
import { formatDateRange, formatDurationLabel } from '../utils/dateUtils';
import { colors, radii, shadows, spacing, typography } from '../theme/tokens';
import { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'HomeTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

interface ShortcutItem {
  key: string;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

export function HomeScreen({ navigation }: Props) {
  const { profile, careerBreaks, savedExplanations, practiceDrafts } = useApp();

  const greetingName = profile?.fullName.trim()
    ? `, ${profile.fullName.trim().split(' ')[0]}`
    : '';

  const shortcuts: ShortcutItem[] = [
    {
      key: 'add',
      label: 'Add a Career Break',
      description: 'Record dates and optional context',
      icon: 'add-circle-outline',
      onPress: () => navigation.navigate('CareerBreakForm'),
    },
    {
      key: 'timeline',
      label: 'My Timeline',
      description: 'View and edit breaks in order',
      icon: 'git-commit-outline',
      onPress: () => navigation.navigate('MainTabs', { screen: 'MyJourneyTab' }),
    },
    {
      key: 'builder',
      label: 'Build an Explanation',
      description: 'Resume, application, or spoken draft',
      icon: 'document-text-outline',
      onPress: () => navigation.navigate('ExplanationBuilder'),
    },
    {
      key: 'practice',
      label: 'Interview Practice',
      description: 'Rehearse calmly with writing tips',
      icon: 'chatbubble-ellipses-outline',
      onPress: () => navigation.navigate('InterviewPractice'),
    },
  ];

  const latestBreak = careerBreaks[careerBreaks.length - 1];

  return (
    <ScreenContainer>
      <View style={styles.topRow}>
        <View style={styles.greetingWrap}>
          <Text style={styles.greeting}>Welcome{greetingName}</Text>
          <Text style={styles.subGreeting}>
            Prepare clear, honest explanations for your career breaks.
          </Text>
        </View>
        <BrandMark size={44} />
      </View>

      <Card tone="soft">
        <View style={styles.heroStats}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{careerBreaks.length}</Text>
            <Text style={styles.statLabel}>
              {careerBreaks.length === 1 ? 'Break' : 'Breaks'}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{savedExplanations.length}</Text>
            <Text style={styles.statLabel}>Saved Drafts</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{practiceDrafts.length}</Text>
            <Text style={styles.statLabel}>Practiced</Text>
          </View>
        </View>
      </Card>

      <SectionHeader
        title="Quick Shortcuts"
        subtitle="Pick up wherever feels most helpful today"
      />

      <View style={styles.grid}>
        {shortcuts.map((item) => (
          <Pressable
            key={item.key}
            onPress={item.onPress}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityHint={item.description}
            style={({ pressed }) => [styles.shortcutCard, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.shortcutIcon}>
              <Ionicons name={item.icon} size={22} color={colors.primary} />
            </View>
            <Text style={styles.shortcutTitle}>{item.label}</Text>
            <Text style={styles.shortcutDesc}>{item.description}</Text>
          </Pressable>
        ))}
      </View>

      {careerBreaks.length === 0 ? (
        <EmptyState
          icon="compass-outline"
          title="Your timeline starts empty"
          description="Resumenest never uses sample histories. Add a career break when you are ready — share only the details you feel comfortable including."
          actionLabel="Add a Career Break"
          onAction={() => navigation.navigate('CareerBreakForm')}
        />
      ) : (
        <>
          <SectionHeader
            title="Most Recent Entry"
            actionLabel="View All"
            onAction={() => navigation.navigate('MainTabs', { screen: 'MyJourneyTab' })}
          />
          {latestBreak ? (
            <Pressable
              onPress={() =>
                navigation.navigate('CareerBreakDetail', { breakId: latestBreak.id })
              }
              style={({ pressed }) => [pressed && { opacity: 0.88 }]}
            >
              <Card>
                <View style={styles.entryHeader}>
                  <Badge
                    label={getCategoryDisplayLabel(
                      latestBreak.category,
                      latestBreak.customCategoryLabel,
                    )}
                    tone="primary"
                  />
                  {latestBreak.isOngoing ? (
                    <Badge label="Ongoing" tone="success" />
                  ) : null}
                </View>
                <Text style={styles.entryTitle}>{latestBreak.title}</Text>
                <Text style={styles.entryDate}>
                  {formatDateRange(
                    latestBreak.startDate,
                    latestBreak.endDate,
                    latestBreak.isOngoing,
                  )}
                  {' • '}
                  {formatDurationLabel(
                    latestBreak.startDate,
                    latestBreak.endDate,
                    latestBreak.isOngoing,
                  )}
                </Text>
                {latestBreak.description ? (
                  <Text style={styles.entrySummary} numberOfLines={2}>
                    {latestBreak.description}
                  </Text>
                ) : null}
              </Card>
            </Pressable>
          ) : null}
        </>
      )}

      <Card tone="info">
        <View style={styles.privacyRow}>
          <Ionicons name="lock-closed-outline" size={18} color={colors.info} />
          <Text style={styles.privacyText}>
            You control what you disclose. Every explanation stays strictly grounded in
            the information you enter.
          </Text>
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  greetingWrap: { flex: 1, gap: 4 },
  greeting: { ...typography.h1, color: colors.textPrimary },
  subGreeting: { ...typography.bodySmall, color: colors.textSecondary },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    ...typography.h2,
    color: colors.primary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.primaryBorder,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  shortcutCard: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadows.card,
  },
  shortcutIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutTitle: { ...typography.label, fontSize: 14, color: colors.textPrimary },
  shortcutDesc: { ...typography.caption, color: colors.textSecondary },
  entryHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  entryTitle: { ...typography.h3, color: colors.textPrimary },
  entryDate: { ...typography.bodySmall, color: colors.textSecondary },
  entrySummary: { ...typography.bodySmall, color: colors.textPrimary },
  privacyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  privacyText: {
    flex: 1,
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
