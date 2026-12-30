import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '../components/UI';
import { useApp } from '../state/AppContext';
import { getCategoryDisplayLabel } from '../features/categories/categories';
import {
  detectTimelineRelations,
  formatDateRange,
  formatDurationLabel,
  sortBreaksChronologically,
} from '../utils/dateUtils';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'MyJourneyTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function MyJourneyScreen({ navigation }: Props) {
  const { hydrated, loadError, refreshData, careerBreaks } = useApp();
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  const ordered = useMemo(
    () => sortBreaksChronologically(careerBreaks, order),
    [careerBreaks, order],
  );

  const relations = useMemo(
    () => detectTimelineRelations(careerBreaks),
    [careerBreaks],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered.filter((item) => {
      const cat = getCategoryDisplayLabel(item.category, item.customCategoryLabel).toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        cat.includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.activitiesAndSkills.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [ordered, query]);

  if (!hydrated) {
    return (
      <ScreenContainer scroll={false}>
        <LoadingState message="Loading your timeline..." />
      </ScreenContainer>
    );
  }

  if (loadError) {
    return (
      <ScreenContainer>
        <ErrorState message={loadError} onRetry={() => void refreshData()} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>My Journey</Text>
          <Text style={styles.subtitle}>
            Your chronological career-break timeline.
          </Text>
        </View>
        <Button
          label="Add"
          icon="add"
          size="sm"
          onPress={() => navigation.navigate('CareerBreakForm')}
        />
      </View>

      {careerBreaks.length > 0 ? (
        <>
          <View style={styles.controlsRow}>
            <View style={styles.searchWrap}>
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                placeholder="Search title, category, or skills..."
                placeholderTextColor={colors.textMuted}
                value={query}
                onChangeText={setQuery}
                style={styles.searchInput}
                accessibilityLabel="Search career breaks"
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              onPress={() => setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              style={styles.sortBtn}
              accessibilityRole="button"
              accessibilityLabel={`Sort order: ${order === 'asc' ? 'oldest first' : 'newest first'}`}
            >
              <Ionicons name="swap-vertical-outline" size={18} color={colors.primary} />
            </Pressable>
          </View>

          {relations.length > 0 ? (
            <Card tone="warning">
              <View style={styles.relationHead}>
                <Ionicons name="git-compare-outline" size={18} color={colors.warning} />
                <Text style={styles.relationTitle}>
                  Separate overlapping or adjacent periods detected
                </Text>
              </View>
              {relations.map((rel, idx) => (
                <Text key={`${rel.breakAId}_${rel.breakBId}_${idx}`} style={styles.relationText}>
                  • {rel.description}
                </Text>
              ))}
            </Card>
          ) : null}

          {careerBreaks.length > 1 ? (
            <Button
              label="Prepare Combined Multi-Break Explanation"
              variant="secondary"
              icon="layers-outline"
              onPress={() => navigation.navigate('ExplanationBuilder', { multiSelect: true })}
            />
          ) : null}
        </>
      ) : null}

      {careerBreaks.length === 0 ? (
        <EmptyState
          icon="calendar-clear-outline"
          title="No career breaks recorded yet"
          description="Add your first break to build a clear chronological timeline. Ongoing breaks are supported."
          actionLabel="Add a Career Break"
          onAction={() => navigation.navigate('CareerBreakForm')}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title="No matching entries"
          description="Try a different keyword or clear your search filter."
          actionLabel="Clear Search"
          onAction={() => setQuery('')}
        />
      ) : (
        <View style={styles.timeline}>
          <SectionHeader
            title={`Timeline (${filtered.length})`}
            subtitle={order === 'asc' ? 'Oldest to newest' : 'Newest to oldest'}
          />
          {filtered.map((item, idx) => {
            const duration = formatDurationLabel(
              item.startDate,
              item.endDate,
              item.isOngoing,
            );
            const isLast = idx === filtered.length - 1;
            return (
              <View key={item.id} style={styles.timelineRow}>
                <View style={styles.rail}>
                  <View
                    style={[
                      styles.node,
                      item.isOngoing && styles.nodeOngoing,
                    ]}
                  />
                  {!isLast ? <View style={styles.connector} /> : null}
                </View>

                <Pressable
                  onPress={() =>
                    navigation.navigate('CareerBreakDetail', { breakId: item.id })
                  }
                  style={({ pressed }) => [styles.entryWrap, pressed && { opacity: 0.88 }]}
                >
                  <Card>
                    <View style={styles.entryTop}>
                      <Text style={styles.dateText}>
                        {formatDateRange(item.startDate, item.endDate, item.isOngoing)}
                      </Text>
                      {duration ? <Text style={styles.durationText}>{duration}</Text> : null}
                    </View>

                    <Text style={styles.entryTitle}>{item.title}</Text>

                    <View style={styles.badges}>
                      <Badge
                        label={getCategoryDisplayLabel(
                          item.category,
                          item.customCategoryLabel,
                        )}
                        tone="primary"
                      />
                      {item.isOngoing ? <Badge label="Ongoing" tone="success" /> : null}
                    </View>

                    {item.description ? (
                      <Text style={styles.summary} numberOfLines={2}>
                        {item.description}
                      </Text>
                    ) : (
                      <Text style={styles.summaryMuted}>
                        No summary added yet — tap to view or edit.
                      </Text>
                    )}

                    <View style={styles.cardFooter}>
                      <Text style={styles.skillsCount}>
                        {item.activitiesAndSkills.length}{' '}
                        {item.activitiesAndSkills.length === 1 ? 'activity/skill' : 'activities/skills'}
                      </Text>
                      <Pressable
                        onPress={() =>
                          navigation.navigate('CareerBreakForm', { breakId: item.id })
                        }
                        hitSlop={8}
                        style={styles.editLink}
                      >
                        <Ionicons name="create-outline" size={16} color={colors.primary} />
                        <Text style={styles.editLinkText}>Edit</Text>
                      </Pressable>
                    </View>
                  </Card>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.bodySmall, color: colors.textSecondary },
  controlsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: layout.touchTargetMin,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    ...typography.bodySmall,
    paddingVertical: spacing.sm,
  },
  sortBtn: {
    width: layout.touchTargetMin,
    height: layout.touchTargetMin,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relationHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  relationTitle: { ...typography.label, color: colors.warning, flex: 1 },
  relationText: { ...typography.bodySmall, color: colors.textPrimary },
  timeline: { gap: spacing.sm },
  timelineRow: { flexDirection: 'row', gap: spacing.md },
  rail: {
    width: 18,
    alignItems: 'center',
    paddingTop: 22,
  },
  node: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.primarySoft,
  },
  nodeOngoing: {
    backgroundColor: colors.success,
    borderColor: colors.successSoft,
  },
  connector: {
    flex: 1,
    width: 2,
    backgroundColor: colors.borderStrong,
    marginTop: 6,
  },
  entryWrap: { flex: 1, paddingBottom: spacing.sm },
  entryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dateText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
  durationText: { ...typography.caption, color: colors.textMuted },
  entryTitle: { ...typography.h3, color: colors.textPrimary },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  summary: { ...typography.bodySmall, color: colors.textSecondary },
  summaryMuted: { ...typography.bodySmall, color: colors.textMuted, fontStyle: 'italic' },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceSubtle,
  },
  skillsCount: { ...typography.caption, color: colors.textMuted },
  editLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editLinkText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
});
