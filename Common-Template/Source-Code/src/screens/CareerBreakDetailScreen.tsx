import React from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ScreenContainer,
} from '../components/UI';
import { useApp } from '../state/AppContext';
import { getCategoryDisplayLabel } from '../features/categories/categories';
import { formatDateRange, formatDurationLabel } from '../utils/dateUtils';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CareerBreakDetail'>;

export function CareerBreakDetailScreen({ route, navigation }: Props) {
  const { breakId } = route.params;
  const { careerBreaks, deleteCareerBreak } = useApp();
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const entry = careerBreaks.find((b) => b.id === breakId);

  if (!entry) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <EmptyState
          icon="document-outline"
          title="Entry not found"
          description="This career-break entry may have been deleted."
          actionLabel="Back to My Journey"
          onAction={() =>
            navigation.navigate('MainTabs', { screen: 'MyJourneyTab' })
          }
        />
      </ScreenContainer>
    );
  }

  const performDelete = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteCareerBreak(entry.id);
      navigation.goBack();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete this entry.');
    } finally {
      setDeleting(false);
    }
  };

  const confirmDelete = () => {
    const message = `Delete "${entry.title}" and any single-break explanations linked only to it? This cannot be undone.`;
    if (Platform.OS === 'web') {
      const ok = typeof window !== 'undefined' && window.confirm(message);
      if (ok) void performDelete();
      return;
    }
    Alert.alert('Delete career break?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void performDelete() },
    ]);
  };

  const duration = formatDurationLabel(entry.startDate, entry.endDate, entry.isOngoing);

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <Card>
        <View style={styles.badgeRow}>
          <Badge
            label={getCategoryDisplayLabel(entry.category, entry.customCategoryLabel)}
            tone="primary"
          />
          {entry.isOngoing ? <Badge label="Ongoing" tone="success" /> : null}
        </View>
        <Text style={styles.title}>{entry.title}</Text>
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={16} color={colors.primary} />
          <Text style={styles.dateText}>
            {formatDateRange(entry.startDate, entry.endDate, entry.isOngoing)}
            {duration ? ` • ${duration}` : ''}
          </Text>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Your Description</Text>
        {entry.description ? (
          <Text style={styles.body}>{entry.description}</Text>
        ) : (
          <Text style={styles.emptyText}>
            No description provided. You can add one anytime — or leave it optional.
          </Text>
        )}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Activities & Skills Developed</Text>
        {entry.activitiesAndSkills.length > 0 ? (
          <View style={styles.pillWrap}>
            {entry.activitiesAndSkills.map((item, idx) => (
              <View key={`${item}_${idx}`} style={styles.skillPill}>
                <Text style={styles.skillText}>{item}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>
            None listed yet. Generated explanations will never invent activities you
            did not add here.
          </Text>
        )}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Private Notes</Text>
        {entry.notes ? (
          <Text style={styles.body}>{entry.notes}</Text>
        ) : (
          <Text style={styles.emptyText}>No private notes saved.</Text>
        )}
      </Card>

      <Button
        label="Build an Explanation from This Entry"
        size="lg"
        icon="document-text-outline"
        disabled={deleting}
        onPress={() =>
          navigation.navigate('ExplanationBuilder', { initialBreakId: entry.id })
        }
      />

      {deleteError ? (
        <Card tone="danger">
          <Text style={styles.deleteError}>{deleteError}</Text>
        </Card>
      ) : null}

      <View style={styles.actionRow}>
        <Button
          label="Edit"
          variant="outline"
          icon="create-outline"
          style={{ flex: 1 }}
          disabled={deleting}
          onPress={() => navigation.navigate('CareerBreakForm', { breakId: entry.id })}
        />
        <Button
          label="Delete"
          variant="danger"
          icon="trash-outline"
          style={{ flex: 1 }}
          loading={deleting}
          onPress={confirmDelete}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: { ...typography.h1, color: colors.textPrimary },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dateText: { ...typography.bodyMedium, color: colors.textSecondary },
  sectionTitle: { ...typography.label, color: colors.textSecondary },
  body: { ...typography.body, color: colors.textPrimary },
  deleteError: { ...typography.bodySmall, color: colors.danger },
  emptyText: { ...typography.bodySmall, color: colors.textMuted, fontStyle: 'italic' },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  skillPill: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  skillText: { ...typography.caption, fontSize: 13, color: colors.primary },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
});
