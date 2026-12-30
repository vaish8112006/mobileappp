import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Badge,
  Button,
  Card,
  Chip,
  InputField,
  ScreenContainer,
} from '../components/UI';
import {
  buildDraftForQuestion,
  evaluatePracticeAnswer,
  INTERVIEW_QUESTIONS,
} from '../features/practice/interviewPractice';
import { useApp } from '../state/AppContext';
import { PracticeFeedback } from '../types';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { RootStackParamList } from '../navigation/types';
import { apiClient, hasAuthenticatedApiSession } from '../services/api';

type Props = NativeStackScreenProps<RootStackParamList, 'InterviewPractice'>;

export function InterviewPracticeScreen({ route }: Props) {
  const { careerBreaks, practiceDrafts, profile, upsertPracticeDraft } = useApp();

  const [selectedQuestionId, setSelectedQuestionId] = useState(
    route.params?.initialQuestionId ?? INTERVIEW_QUESTIONS[0].id,
  );
  const [selectedBreakId, setSelectedBreakId] = useState<string | null>(
    route.params?.breakId ?? (careerBreaks[0]?.id ?? null),
  );
  const [draft, setDraft] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<PracticeFeedback | null>(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const activeQuestion =
    INTERVIEW_QUESTIONS.find((q) => q.id === selectedQuestionId) ??
    INTERVIEW_QUESTIONS[0];

  const scopedBreaks = useMemo(() => {
    if (selectedQuestionId === 'multiple_breaks') return careerBreaks;
    if (!selectedBreakId) return careerBreaks;
    const found = careerBreaks.find((b) => b.id === selectedBreakId);
    return found ? [found] : careerBreaks;
  }, [careerBreaks, selectedBreakId, selectedQuestionId]);

  const draftBreakId = selectedQuestionId === 'multiple_breaks' ? null : selectedBreakId;
  const savedDraft = useMemo(
    () =>
      practiceDrafts.find(
        (d) => d.questionId === selectedQuestionId && d.careerBreakId === draftBreakId,
      ),
    [practiceDrafts, selectedQuestionId, draftBreakId],
  );

  useEffect(() => {
    if (savedDraft) {
      setDraft(savedDraft.draftAnswer);
    } else {
      setDraft(
        buildDraftForQuestion(
          selectedQuestionId,
          scopedBreaks,
          profile?.targetRole ?? '',
        ),
      );
    }
    setSavedNotice(false);
    setSaveError(null);
  }, [selectedQuestionId, selectedBreakId, savedDraft, scopedBreaks, profile?.targetRole]);

  useEffect(() => {
    let active = true;
    setFeedback(null);
    setFeedbackError(null);
    setFeedbackLoading(true);

    const timer = setTimeout(() => {
      const loadFeedback = async () => {
        try {
          const remoteSession = await hasAuthenticatedApiSession();
          const result = remoteSession
            ? await apiClient.getPracticeFeedback(draft, profile?.targetRole ?? '')
            : evaluatePracticeAnswer(draft, profile?.targetRole ?? '');
          if (active) setFeedback(result);
        } catch (err) {
          if (active) {
            setFeedbackError(
              err instanceof Error ? err.message : 'Unable to load writing feedback.',
            );
          }
        } finally {
          if (active) setFeedbackLoading(false);
        }
      };
      void loadFeedback();
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft, profile?.targetRole]);

  const handleLoadGeneratedDraft = () => {
    const next = buildDraftForQuestion(
      selectedQuestionId,
      scopedBreaks,
      profile?.targetRole ?? '',
    );
    setDraft(next);
    setSavedNotice(false);
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaving(true);
    try {
      await upsertPracticeDraft(selectedQuestionId, draftBreakId, draft);
      setSavedNotice(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save this practice draft.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <Card tone="soft">
        <Text style={styles.bannerTitle}>Non-judgmental practice guidance</Text>
        <Text style={styles.bannerText}>
          We only offer writing tips on clarity, relevance, honesty, and conciseness.
          Resumenest never scores or judges you based on the reason for your career break.
        </Text>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Choose a Question</Text>
        <View style={styles.chipWrap}>
          {INTERVIEW_QUESTIONS.map((q, idx) => (
            <Chip
              key={q.id}
              label={`Q${idx + 1}: ${q.id.replace(/_/g, ' ')}`}
              selected={selectedQuestionId === q.id}
              onPress={() => setSelectedQuestionId(q.id)}
            />
          ))}
        </View>
        <View style={styles.questionBox}>
          <Text style={styles.questionPrompt}>{activeQuestion.prompt}</Text>
          <Text style={styles.questionMeta}>Focus: {activeQuestion.focus}</Text>
          <Text style={styles.questionTip}>Tip: {activeQuestion.tip}</Text>
        </View>
      </Card>

      {careerBreaks.length > 1 && selectedQuestionId !== 'multiple_breaks' ? (
        <Card>
          <Text style={styles.sectionTitle}>Reference Career Break</Text>
          <View style={styles.chipWrap}>
            {careerBreaks.map((b) => (
              <Chip
                key={b.id}
                label={b.title}
                selected={selectedBreakId === b.id}
                onPress={() => setSelectedBreakId(b.id)}
              />
            ))}
          </View>
        </Card>
      ) : null}

      <Card>
        <InputField
          label="Your Rehearsal Answer"
          multiline
          placeholder={
            careerBreaks.length === 0
              ? 'Write your answer in your own words, or add a career break first to generate a starting draft.'
              : 'Read aloud and refine until it feels natural and true to you.'
          }
          value={draft}
          onChangeText={(v) => {
            setDraft(v);
            setSavedNotice(false);
            setSaveError(null);
          }}
          error={saveError}
          style={{ minHeight: 132 }}
        />

        <View style={styles.metaRow}>
          {feedback ? (
            <>
              <Badge label={`${feedback.wordCount} words`} />
              <Badge label={`~${feedback.estimatedSeconds}s spoken`} tone="primary" />
            </>
          ) : null}
        </View>

        <View style={styles.btnRow}>
          {careerBreaks.length > 0 ? (
            <Button
              label="Draft from Timeline"
              variant="outline"
              size="sm"
              icon="refresh-outline"
              onPress={handleLoadGeneratedDraft}
              style={{ flex: 1 }}
            />
          ) : null}
          <Button
            label={savedNotice ? 'Saved!' : 'Save Draft'}
            size="sm"
            icon={savedNotice ? 'checkmark' : 'bookmark-outline'}
            onPress={() => void handleSave()}
            loading={saving}
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Constructive Writing Feedback</Text>
        {feedbackLoading ? (
          <Text style={styles.feedbackSummary}>Reviewing clarity and conciseness...</Text>
        ) : null}
        {feedbackError ? <Text style={styles.feedbackError}>{feedbackError}</Text> : null}
        {feedback ? (
          <>
            <Text style={styles.feedbackSummary}>{feedback.summary}</Text>
            <View style={styles.pointsList}>
              {feedback.points.map((pt) => (
                <View
                  key={pt.dimension}
                  style={[
                    styles.pointRow,
                    pt.status === 'strong' ? styles.pointStrong : styles.pointSuggest,
                  ]}
                >
                  <Ionicons
                    name={
                      pt.status === 'strong'
                        ? 'checkmark-circle-outline'
                        : 'bulb-outline'
                    }
                    size={18}
                    color={pt.status === 'strong' ? colors.success : colors.primary}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.pointDim}>{pt.dimension}</Text>
                    <Text style={styles.pointMsg}>{pt.message}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  bannerTitle: { ...typography.label, color: colors.primary },
  bannerText: { ...typography.bodySmall, color: colors.textSecondary },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  questionBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.xs + 2,
  },
  questionPrompt: { ...typography.h3, color: colors.textPrimary },
  questionMeta: { ...typography.bodySmall, color: colors.textSecondary },
  questionTip: { ...typography.caption, color: colors.primary },
  metaRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  feedbackSummary: { ...typography.bodySmall, color: colors.textSecondary },
  feedbackError: { ...typography.bodySmall, color: colors.danger },
  pointsList: { gap: spacing.sm },
  pointRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  pointStrong: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
  },
  pointSuggest: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  pointDim: { ...typography.label, color: colors.textPrimary },
  pointMsg: { ...typography.bodySmall, color: colors.textSecondary },
});
