import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  InputField,
  ScreenContainer,
} from '../components/UI';
import {
  combineExplanationSections,
  EXPLANATION_FORMATS,
  EXPLANATION_LENGTHS,
  EXPLANATION_TONES,
  generateExplanationSections,
} from '../features/explanation/explanationBuilder';
import { useApp } from '../state/AppContext';
import {
  ExplanationFormat,
  ExplanationLength,
  ExplanationTone,
} from '../types';
import { detectTimelineRelations, formatDateRange } from '../utils/dateUtils';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { RootStackParamList } from '../navigation/types';
import { apiClient, hasAuthenticatedApiSession } from '../services/api';

type Props = NativeStackScreenProps<RootStackParamList, 'ExplanationBuilder'>;

export function ExplanationBuilderScreen({ route, navigation }: Props) {
  const { careerBreaks, profile, saveExplanation } = useApp();

  const initialSelected = useMemo(() => {
    if (route.params?.multiSelect && careerBreaks.length > 0) {
      return careerBreaks.map((b) => b.id);
    }
    if (route.params?.initialBreakId) {
      return [route.params.initialBreakId];
    }
    return careerBreaks.length > 0 ? [careerBreaks[0].id] : [];
  }, [careerBreaks, route.params?.initialBreakId, route.params?.multiSelect]);

  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelected);
  const [format, setFormat] = useState<ExplanationFormat>('interview_spoken');
  const [length, setLength] = useState<ExplanationLength>('concise');
  const [tone, setTone] = useState<ExplanationTone>(
    profile?.preferredTone ?? 'professional',
  );
  const [label, setLabel] = useState('');

  const [contextSentence, setContextSentence] = useState('');
  const [activitiesSentence, setActivitiesSentence] = useState('');
  const [readinessSentence, setReadinessSentence] = useState('');
  const [transitionSentence, setTransitionSentence] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [generationLoading, setGenerationLoading] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedBreaks = useMemo(
    () => careerBreaks.filter((b) => selectedIds.includes(b.id)),
    [careerBreaks, selectedIds],
  );

  const relations = useMemo(
    () => detectTimelineRelations(selectedBreaks),
    [selectedBreaks],
  );

  // Regenerate from the backend for authenticated accounts, or locally for local-only use.
  useEffect(() => {
    let active = true;
    const generate = async () => {
      setGenerationLoading(true);
      setGenerationError(null);
      setSaveError(null);
      setSavedNotice(false);

      try {
        if (selectedBreaks.length === 0) {
          setContextSentence('');
          setActivitiesSentence('');
          setReadinessSentence('');
          setTransitionSentence('');
          return;
        }
        const remoteSession = await hasAuthenticatedApiSession();
        const generated = remoteSession
          ? await apiClient.generateExplanation({
              careerBreakIds: selectedBreaks.map((item) => item.id),
              format,
              length,
              tone,
              targetRole: profile?.targetRole ?? '',
            })
          : generateExplanationSections({
              breaks: selectedBreaks,
              format,
              length,
              tone,
              targetRole: profile?.targetRole ?? '',
            });
        if (!active) return;
        setContextSentence(generated.contextSentence);
        setActivitiesSentence(generated.activitiesSentence);
        setReadinessSentence(generated.readinessSentence);
        setTransitionSentence(generated.transitionSentence);
      } catch (err) {
        if (!active) return;
        setContextSentence('');
        setActivitiesSentence('');
        setReadinessSentence('');
        setTransitionSentence('');
        setGenerationError(
          err instanceof Error ? err.message : 'Unable to generate an explanation.',
        );
      } finally {
        if (active) setGenerationLoading(false);
      }
    };
    void generate();
    return () => {
      active = false;
    };
  }, [selectedBreaks, format, length, tone, profile?.targetRole]);

  const combinedText = useMemo(
    () =>
      combineExplanationSections({
        contextSentence,
        activitiesSentence,
        readinessSentence,
        transitionSentence,
      }),
    [contextSentence, activitiesSentence, readinessSentence, transitionSentence],
  );

  const toggleBreakId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id],
    );
  };

  const handleCopy = async () => {
    if (!combinedText) return;
    await Clipboard.setStringAsync(combinedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    if (selectedBreaks.length === 0 || !combinedText) return;
    setSaveError(null);
    const defaultLabel =
      selectedBreaks.length > 1
        ? `Combined (${selectedBreaks.length} breaks)`
        : selectedBreaks[0].title;
    try {
      await saveExplanation({
        careerBreakIds: selectedBreaks.map((b) => b.id),
        label: label.trim() || defaultLabel,
        format,
        length,
        tone,
        contextSentence: contextSentence.trim(),
        activitiesSentence: activitiesSentence.trim(),
        readinessSentence: readinessSentence.trim(),
        transitionSentence: transitionSentence.trim(),
        fullText: combinedText,
      });
      setSavedNotice(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save this explanation.');
    }
  };

  if (careerBreaks.length === 0) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <EmptyState
          icon="document-text-outline"
          title="Add a career break first"
          description="Resumenest builds explanations strictly from information you enter. Add at least one career break to start drafting."
          actionLabel="Add a Career Break"
          onAction={() => navigation.navigate('CareerBreakForm')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <Card tone="soft">
        <View style={styles.honestRow}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
          <Text style={styles.honestText}>
            Truthful by design: suggestions use your saved break details and target
            role. Add or edit readiness language only if it reflects your experience.
          </Text>
        </View>
      </Card>
      {generationLoading || generationError ? (
        <Card tone={generationError ? 'danger' : 'info'}>
          <Text style={styles.helper}>
            {generationLoading ? 'Preparing your explanation...' : generationError}
          </Text>
        </Card>
      ) : null}

      <Card>
        <Text style={styles.sectionTitle}>1. Choose Career Break(s)</Text>
        <Text style={styles.helper}>
          Select one break for an individual answer, or multiple to prepare a combined
          timeline overview (periods are never merged automatically).
        </Text>
        <View style={styles.chipWrap}>
          {careerBreaks.map((b) => (
            <Chip
              key={b.id}
              label={`${b.title} (${formatDateRange(b.startDate, b.endDate, b.isOngoing)})`}
              selected={selectedIds.includes(b.id)}
              onPress={() => toggleBreakId(b.id)}
            />
          ))}
        </View>
        {relations.length > 0 ? (
          <View style={styles.warningNote}>
            <Ionicons name="git-compare-outline" size={16} color={colors.warning} />
            <Text style={styles.warningText}>
              Selected breaks include overlapping or adjacent dates; they are presented
              as distinct periods.
            </Text>
          </View>
        ) : null}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>2. Format, Length & Tone</Text>

        <Text style={styles.subLabel}>Format</Text>
        <View style={styles.chipWrap}>
          {EXPLANATION_FORMATS.map((f) => (
            <Chip
              key={f.id}
              label={f.label}
              selected={format === f.id}
              onPress={() => setFormat(f.id)}
            />
          ))}
        </View>
        <Text style={styles.helper}>
          {EXPLANATION_FORMATS.find((f) => f.id === format)?.description}
        </Text>

        <Text style={styles.subLabel}>Length</Text>
        <View style={styles.chipWrap}>
          {EXPLANATION_LENGTHS.map((l) => (
            <Chip
              key={l.id}
              label={l.label}
              selected={length === l.id}
              onPress={() => setLength(l.id)}
            />
          ))}
        </View>

        <Text style={styles.subLabel}>Tone</Text>
        <View style={styles.chipWrap}>
          {EXPLANATION_TONES.map((t) => (
            <Chip
              key={t.id}
              label={t.label}
              selected={tone === t.id}
              onPress={() => setTone(t.id)}
            />
          ))}
        </View>
        <Text style={styles.helper}>
          {EXPLANATION_TONES.find((t) => t.id === tone)?.description}
        </Text>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>3. Review & Edit Every Sentence</Text>
        <Text style={styles.helper}>
          Adjust wording freely. Leave any optional sentence blank to omit it.
        </Text>

        <InputField
          label="Brief Context"
          multiline
          value={contextSentence}
          onChangeText={(v) => {
            setContextSentence(v);
            setSavedNotice(false);
          }}
        />
        <InputField
          label="How the Time Was Used"
          optional
          multiline
          placeholder="No activities recorded — add activities on your break entry or write your own line."
          value={activitiesSentence}
          onChangeText={(v) => {
            setActivitiesSentence(v);
            setSavedNotice(false);
          }}
        />
        <InputField
          label="Relevant Learning or Readiness"
          optional
          multiline
          placeholder="Add a learning or readiness point only if it reflects what you provided."
          value={readinessSentence}
          onChangeText={(v) => {
            setReadinessSentence(v);
            setSavedNotice(false);
          }}
        />
        <InputField
          label="Positive Transition Back to Work"
          optional
          multiline
          value={transitionSentence}
          onChangeText={(v) => {
            setTransitionSentence(v);
            setSavedNotice(false);
          }}
        />
      </Card>

      <Card tone="success">
        <Text style={styles.previewLabel}>Final Preview</Text>
        <Text style={styles.previewText}>
          {combinedText || 'Add text in any section above to preview your explanation.'}
        </Text>
        <InputField
          label="Label for Saving"
          optional
          placeholder="e.g., Product Manager application draft"
          value={label}
          onChangeText={setLabel}
        />
        <View style={styles.buttonRow}>
          <Button
            label={copied ? 'Copied' : 'Copy'}
            icon={copied ? 'checkmark' : 'copy-outline'}
            variant="outline"
            onPress={() => void handleCopy()}
            style={{ flex: 1 }}
          />
          <Button
            label={savedNotice ? 'Saved!' : 'Save Draft'}
            icon={savedNotice ? 'checkmark-circle' : 'bookmark-outline'}
            onPress={() => void handleSave()}
            disabled={generationLoading || Boolean(generationError) || !combinedText}
            style={{ flex: 1 }}
          />
        </View>
        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  honestRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  honestText: { flex: 1, ...typography.bodySmall, color: colors.textPrimary },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  subLabel: { ...typography.label, color: colors.textSecondary, marginTop: spacing.xs },
  helper: { ...typography.caption, color: colors.textSecondary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  warningNote: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    alignItems: 'center',
    backgroundColor: colors.warningSoft,
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
  },
  warningText: { flex: 1, ...typography.caption, color: colors.warning },
  previewLabel: { ...typography.label, color: colors.success },
  previewText: { ...typography.body, color: colors.textPrimary, lineHeight: 24 },
  errorText: { ...typography.caption, color: colors.danger },
  buttonRow: { flexDirection: 'row', gap: spacing.md },
});
