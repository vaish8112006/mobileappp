import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Button,
  Card,
  Chip,
  InputField,
  ScreenContainer,
} from '../components/UI';
import { DatePickerField } from '../components/DatePickerField';
import { CAREER_BREAK_CATEGORIES } from '../features/categories/categories';
import { useApp } from '../state/AppContext';
import { CareerBreakCategoryId } from '../types';
import { formatDurationLabel } from '../utils/dateUtils';
import {
  CareerBreakValidationErrors,
  parseActivitiesList,
  validateCareerBreakInput,
} from '../utils/validation';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CareerBreakForm'>;

export function CareerBreakFormScreen({ route, navigation }: Props) {
  const breakId = route.params?.breakId;
  const { careerBreaks, addCareerBreak, updateCareerBreak } = useApp();
  const existing = breakId ? careerBreaks.find((b) => b.id === breakId) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [startDate, setStartDate] = useState(existing?.startDate ?? '');
  const [endDate, setEndDate] = useState<string | null>(existing?.endDate ?? null);
  const [isOngoing, setIsOngoing] = useState(existing?.isOngoing ?? false);
  const [category, setCategory] = useState<CareerBreakCategoryId | null>(
    existing?.category ?? null,
  );
  const [customCategoryLabel, setCustomCategoryLabel] = useState(
    existing?.customCategoryLabel ?? '',
  );
  const [description, setDescription] = useState(existing?.description ?? '');
  const [activitiesRaw, setActivitiesRaw] = useState(
    existing?.activitiesAndSkills.join(', ') ?? '',
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<CareerBreakValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setStartDate(existing.startDate);
      setEndDate(existing.endDate);
      setIsOngoing(existing.isOngoing);
      setCategory(existing.category);
      setCustomCategoryLabel(existing.customCategoryLabel);
      setDescription(existing.description);
      setActivitiesRaw(existing.activitiesAndSkills.join(', '));
      setNotes(existing.notes);
    }
  }, [existing]);

  const durationPreview =
    startDate && (endDate || isOngoing)
      ? formatDurationLabel(startDate, endDate, isOngoing)
      : '';

  const handleSave = async () => {
    setSaveError(null);
    const input = {
      title,
      startDate,
      endDate: isOngoing ? null : endDate,
      isOngoing,
      category,
      customCategoryLabel,
      description,
      activitiesAndSkills: parseActivitiesList(activitiesRaw),
      notes,
    };

    const nextErrors = validateCareerBreakInput(input);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      if (existing) {
        await updateCareerBreak(existing.id, input);
        navigation.goBack();
      } else {
        const created = await addCareerBreak(input);
        navigation.replace('CareerBreakDetail', { breakId: created.id });
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save this career break.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <Card tone="soft">
        <Text style={styles.bannerTitle}>Share only what feels comfortable</Text>
        <Text style={styles.bannerText}>
          Categories, descriptions, and notes are optional. You never need to include
          sensitive medical, legal, or private details to build a clear explanation.
        </Text>
      </Card>

      <Card>
        <InputField
          label="Short Title"
          placeholder="e.g., Family break, Upskilling period, Relocation"
          value={title}
          onChangeText={(v) => {
            setTitle(v);
            if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
          }}
          error={errors.title}
          helper="Used only to label this entry on your timeline."
        />

        <DatePickerField
          label="Start Date"
          value={startDate}
          helper="Required to place this break on your timeline."
          onChange={(iso) => {
            setStartDate(iso);
            if (errors.dates) setErrors((prev) => ({ ...prev, dates: undefined }));
          }}
        />

        <View style={styles.switchRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.switchLabel}>This break is ongoing</Text>
            <Text style={styles.switchSub}>
              Turn off when you have an end date.
            </Text>
          </View>
          <Switch
            value={isOngoing}
            onValueChange={(val) => {
              setIsOngoing(val);
              if (errors.dates) setErrors((prev) => ({ ...prev, dates: undefined }));
            }}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>

        <DatePickerField
          label="End Date"
          value={endDate}
          disabled={isOngoing}
          onChange={(iso) => {
            setEndDate(iso);
            if (errors.dates) setErrors((prev) => ({ ...prev, dates: undefined }));
          }}
          helper={
            durationPreview && !errors.dates
              ? `Estimated length: ${durationPreview}`
              : !isOngoing
                ? 'Select an end date, or mark this break as ongoing.'
                : undefined
          }
        />

        {errors.dates ? <Text style={styles.dateError}>{errors.dates}</Text> : null}
      </Card>

      <Card>
        <View style={styles.sectionTop}>
          <Text style={styles.cardHeading}>Category</Text>
          <Text style={styles.optionalLabel}>Optional</Text>
        </View>
        <Text style={styles.helperCopy}>
          Tap a category that fits — or skip it completely. Tap again to clear.
        </Text>
        <View style={styles.chipWrap}>
          {CAREER_BREAK_CATEGORIES.map((cat) => (
            <Chip
              key={cat.id}
              label={cat.label}
              icon={cat.iconName}
              selected={category === cat.id}
              onPress={() =>
                setCategory((prev) => (prev === cat.id ? null : cat.id))
              }
            />
          ))}
        </View>
        {category ? (
          <Text style={styles.selectedDesc}>
            {CAREER_BREAK_CATEGORIES.find((c) => c.id === category)?.description}
          </Text>
        ) : null}

        <InputField
          label="Your Own Category Label"
          optional
          placeholder="Optional custom label (especially if you chose Other)"
          value={customCategoryLabel}
          onChangeText={setCustomCategoryLabel}
          error={errors.customCategoryLabel}
        />
      </Card>

      <Card>
        <InputField
          label="Brief Description"
          optional
          multiline
          placeholder="Keep it high-level — only what you would be comfortable referencing."
          value={description}
          onChangeText={setDescription}
        />

        <InputField
          label="Activities or Skills Developed"
          optional
          multiline
          placeholder="Separate with commas or new lines (only what you actually did)"
          value={activitiesRaw}
          onChangeText={setActivitiesRaw}
          helper="Explanations only mention activities you explicitly list here."
        />

        <InputField
          label="Private Notes"
          optional
          multiline
          placeholder="Personal reminders for your own prep (not required for explanations)"
          value={notes}
          onChangeText={setNotes}
        />
      </Card>

      <Button
        label={existing ? 'Save Changes' : 'Save Career Break'}
        size="lg"
        icon="checkmark"
        onPress={() => void handleSave()}
        loading={saving}
      />
      <Button
        label="Cancel"
        variant="ghost"
        onPress={() => navigation.goBack()}
      />
      {saveError ? (
        <Card tone="danger">
          <Text style={styles.dateError}>{saveError}</Text>
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  bannerTitle: { ...typography.label, color: colors.primary },
  bannerText: { ...typography.bodySmall, color: colors.textSecondary },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  switchLabel: { ...typography.label, color: colors.textPrimary },
  switchSub: { ...typography.caption, color: colors.textSecondary },
  dateError: { ...typography.caption, color: colors.danger },
  sectionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeading: { ...typography.h3, color: colors.textPrimary },
  optionalLabel: { ...typography.caption, color: colors.textMuted },
  helperCopy: { ...typography.bodySmall, color: colors.textSecondary },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  selectedDesc: {
    ...typography.caption,
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
  },
});
