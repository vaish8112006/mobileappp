import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borders, colors, layout, radii, spacing, typography } from '../theme/tokens';
import { buildIsoDate, daysInMonth, formatIsoDate, isValidIsoDate, todayIsoDate } from '../utils/dateUtils';
import { Button } from './UI';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function DatePickerField({
  label,
  value,
  onChange,
  disabled = false,
  placeholder = 'Select date',
  helper,
}: {
  label: string;
  value: string | null;
  onChange: (isoDate: string) => void;
  disabled?: boolean;
  placeholder?: string;
  helper?: string;
}) {
  const [visible, setVisible] = useState(false);

  const initialParts = useMemo(() => {
    const ref = value && isValidIsoDate(value) ? value : todayIsoDate();
    const [y, m, d] = ref.split('-').map(Number);
    return { year: y, month: m, day: d };
  }, [value]);

  const [year, setYear] = useState(initialParts.year);
  const [month, setMonth] = useState(initialParts.month);
  const [day, setDay] = useState(initialParts.day);

  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear; y >= currentYear - 40; y -= 1) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  const maxDay = daysInMonth(year, month);
  const days = useMemo(() => Array.from({ length: maxDay }, (_, i) => i + 1), [maxDay]);

  const openPicker = () => {
    setYear(initialParts.year);
    setMonth(initialParts.month);
    setDay(initialParts.day);
    setVisible(true);
  };

  const handleConfirm = () => {
    onChange(buildIsoDate(year, month, Math.min(day, maxDay)));
    setVisible(false);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={openPicker}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatIsoDate(value) : placeholder}`}
        style={[styles.trigger, disabled && styles.triggerDisabled]}
      >
        <Ionicons
          name="calendar-outline"
          size={18}
          color={disabled ? colors.textMuted : colors.primary}
        />
        <Text
          style={[
            styles.triggerText,
            (!value || disabled) && { color: colors.textMuted },
          ]}
        >
          {disabled
            ? 'Ongoing (no end date)'
            : value
              ? formatIsoDate(value)
              : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </Pressable>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{label}</Text>
            <Text style={styles.preview}>
              {formatIsoDate(buildIsoDate(year, month, Math.min(day, maxDay)))}
            </Text>

            <Text style={styles.sectionLabel}>Year</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
              {years.map((y) => (
                <Pressable
                  key={y}
                  onPress={() => setYear(y)}
                  style={[styles.pill, year === y && styles.pillSelected]}
                >
                  <Text style={[styles.pillText, year === y && styles.pillTextSelected]}>
                    {y}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.sectionLabel}>Month</Text>
            <View style={styles.monthGrid}>
              {MONTHS.map((labelText, index) => {
                const m = index + 1;
                const active = month === m;
                return (
                  <Pressable
                    key={labelText}
                    onPress={() => {
                      setMonth(m);
                      setDay((prev) => Math.min(prev, daysInMonth(year, m)));
                    }}
                    style={[styles.monthCell, active && styles.pillSelected]}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextSelected]}>
                      {labelText}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Day</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
              {days.map((d) => (
                <Pressable
                  key={d}
                  onPress={() => setDay(d)}
                  style={[styles.dayCell, day === d && styles.pillSelected]}
                >
                  <Text style={[styles.pillText, day === d && styles.pillTextSelected]}>
                    {d}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.actions}>
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => setVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Set Date"
                onPress={handleConfirm}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs + 2 },
  label: { ...typography.label, color: colors.textPrimary },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.touchTargetMin,
    backgroundColor: colors.surface,
    borderWidth: borders.control.width,
    borderColor: borders.control.color,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
  },
  triggerDisabled: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
  },
  triggerText: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  helper: { ...typography.caption, color: colors.textMuted },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.md,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: { ...typography.h3, color: colors.textPrimary },
  preview: {
    ...typography.bodyMedium,
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    alignSelf: 'flex-start',
  },
  sectionLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  rowScroll: { flexGrow: 0 },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSubtle,
    marginRight: spacing.xs + 2,
  },
  pillSelected: {
    backgroundColor: colors.primary,
  },
  pillText: { ...typography.caption, fontSize: 13, color: colors.textPrimary },
  pillTextSelected: { color: colors.textOnPrimary },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  monthCell: {
    width: '23%',
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
  },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
