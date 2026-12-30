import React, { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ScreenContainer,
  SectionHeader,
} from '../components/UI';
import { useApp } from '../state/AppContext';
import { EXPLANATION_FORMATS } from '../features/explanation/explanationBuilder';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'PrepareTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function PrepareScreen({ navigation }: Props) {
  const { careerBreaks, savedExplanations, deleteExplanation, practiceDrafts } = useApp();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const removeExplanation = async (id: string) => {
    setDeleteError(null);
    try {
      await deleteExplanation(id);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete this explanation.');
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await Clipboard.setStringAsync(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const confirmDelete = (id: string, label: string) => {
    const msg = `Remove saved explanation "${label}"?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(msg)) {
        void removeExplanation(id);
      }
      return;
    }
    Alert.alert('Delete explanation?', msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void removeExplanation(id) },
    ]);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Prepare</Text>
        <Text style={styles.subtitle}>
          Turn your saved entries into calm, honest explanations and practice aloud.
        </Text>
      </View>

      <Pressable
        onPress={() => navigation.navigate('ExplanationBuilder')}
        style={({ pressed }) => [pressed && { opacity: 0.88 }]}
      >
        <Card tone="soft">
          <View style={styles.featureRow}>
            <View style={styles.iconBox}>
              <Ionicons name="document-text-outline" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.featureTitle}>Explanation Builder</Text>
              <Text style={styles.featureDesc}>
                Resume gap notes, job-application responses, and spoken answers with
                adjustable tone, length, and sentence-by-sentence editing.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </View>
        </Card>
      </Pressable>

      <Pressable
        onPress={() => navigation.navigate('InterviewPractice')}
        style={({ pressed }) => [pressed && { opacity: 0.88 }]}
      >
        <Card>
          <View style={styles.featureRow}>
            <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={24} color={colors.accent} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.featureTitle}>Interview Practice</Text>
              <Text style={styles.featureDesc}>
                Rehearse common career-break questions with neutral writing guidance on
                clarity, relevance, honesty, and conciseness.
              </Text>
              {practiceDrafts.length > 0 ? (
                <Text style={styles.draftMeta}>
                  {practiceDrafts.length}{' '}
                  {practiceDrafts.length === 1 ? 'draft saved' : 'drafts saved'}
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
        </Card>
      </Pressable>

      {careerBreaks.length === 0 ? (
        <Card tone="info">
          <Text style={styles.noteTitle}>Add a career break to unlock tailored drafts</Text>
          <Text style={styles.noteBody}>
            You can browse interview questions right away, or add a career break so
            Resumenest can draft wording strictly from your own timeline.
          </Text>
          <Button
            label="Add a Career Break"
            size="sm"
            variant="secondary"
            onPress={() => navigation.navigate('CareerBreakForm')}
          />
        </Card>
      ) : null}

      <SectionHeader
        title={`Saved Explanations (${savedExplanations.length})`}
        subtitle="Your approved versions, ready to copy anytime"
      />

      {deleteError ? (
        <Card tone="danger">
          <Text style={styles.noteBody}>{deleteError}</Text>
        </Card>
      ) : null}

      {savedExplanations.length === 0 ? (
        <EmptyState
          icon="bookmarks-outline"
          title="No saved explanations yet"
          description="Build a resume note, application answer, or interview script and save the wording you like."
          actionLabel="Open Explanation Builder"
          onAction={() => navigation.navigate('ExplanationBuilder')}
        />
      ) : (
        savedExplanations.map((exp) => {
          const fmtLabel =
            EXPLANATION_FORMATS.find((f) => f.id === exp.format)?.label ?? exp.format;
          return (
            <Card key={exp.id}>
              <View style={styles.savedHeader}>
                <Badge label={fmtLabel} tone="primary" />
                <Badge label={exp.tone} />
                <Badge label={exp.length} />
              </View>
              {exp.label ? <Text style={styles.savedLabel}>{exp.label}</Text> : null}
              <Text style={styles.savedText}>{exp.fullText}</Text>
              <View style={styles.savedActions}>
                <Button
                  label={copiedId === exp.id ? 'Copied' : 'Copy'}
                  icon={copiedId === exp.id ? 'checkmark' : 'copy-outline'}
                  size="sm"
                  variant="secondary"
                  onPress={() => void handleCopy(exp.id, exp.fullText)}
                />
                <Button
                  label="Delete"
                  icon="trash-outline"
                  size="sm"
                  variant="ghost"
                  onPress={() => confirmDelete(exp.id, exp.label || fmtLabel)}
                />
              </View>
            </Card>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.bodySmall, color: colors.textSecondary },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { ...typography.h3, color: colors.textPrimary },
  featureDesc: { ...typography.bodySmall, color: colors.textSecondary },
  draftMeta: { ...typography.caption, color: colors.accent, fontWeight: '600' },
  noteTitle: { ...typography.label, color: colors.info },
  noteBody: { ...typography.bodySmall, color: colors.textSecondary },
  savedHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  savedLabel: { ...typography.label, color: colors.textPrimary },
  savedText: { ...typography.bodySmall, color: colors.textPrimary, lineHeight: 21 },
  savedActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
});
