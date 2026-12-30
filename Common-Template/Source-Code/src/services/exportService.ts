import { Platform, Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { AppExportBundle } from '../types';
import { getCategoryDisplayLabel } from '../features/categories/categories';
import { formatDateRange, sortBreaksChronologically } from '../utils/dateUtils';

export function buildReadableExport(bundle: AppExportBundle): string {
  const lines: string[] = [
    '# Resumenest — Personal Career-Break Export',
    `Exported: ${bundle.exportedAt}`,
    '',
  ];

  if (bundle.profile) {
    lines.push('## Profile');
    if (bundle.profile.fullName) lines.push(`- Name: ${bundle.profile.fullName}`);
    if (bundle.profile.email) lines.push(`- Email: ${bundle.profile.email}`);
    if (bundle.profile.targetRole) lines.push(`- Target Role: ${bundle.profile.targetRole}`);
    lines.push(`- Preferred Tone: ${bundle.profile.preferredTone}`);
    lines.push('');
  }

  lines.push('## Career-Break Timeline');
  const sorted = sortBreaksChronologically(bundle.careerBreaks, 'asc');
  if (sorted.length === 0) {
    lines.push('No career-break entries saved yet.');
  } else {
    sorted.forEach((b, idx) => {
      lines.push(
        `### ${idx + 1}. ${b.title} (${formatDateRange(b.startDate, b.endDate, b.isOngoing)})`,
      );
      lines.push(`- Category: ${getCategoryDisplayLabel(b.category, b.customCategoryLabel)}`);
      if (b.description) lines.push(`- Description: ${b.description}`);
      if (b.activitiesAndSkills.length > 0) {
        lines.push(`- Activities / Skills: ${b.activitiesAndSkills.join(', ')}`);
      }
      if (b.notes) lines.push(`- Private Notes: ${b.notes}`);
      lines.push('');
    });
  }

  lines.push('## Saved Explanations');
  if (bundle.savedExplanations.length === 0) {
    lines.push('No explanations saved yet.');
  } else {
    bundle.savedExplanations.forEach((exp, idx) => {
      lines.push(`### ${idx + 1}. ${exp.label || 'Explanation'} [${exp.format} • ${exp.tone} • ${exp.length}]`);
      lines.push(exp.fullText);
      lines.push('');
    });
  }

  lines.push('## Interview Practice Drafts');
  if (bundle.practiceDrafts.length === 0) {
    lines.push('No practice drafts saved yet.');
  } else {
    bundle.practiceDrafts.forEach((draft, idx) => {
      lines.push(`### ${idx + 1}. Question: ${draft.questionId}`);
      lines.push(draft.draftAnswer || '(Empty draft)');
      lines.push('');
    });
  }

  return lines.join('\n');
}

export async function exportUserData(
  bundle: AppExportBundle,
  format: 'markdown' | 'json' = 'markdown',
): Promise<{ shared: boolean; preview: string }> {
  const content =
    format === 'json'
      ? JSON.stringify(bundle, null, 2)
      : buildReadableExport(bundle);

  const ext = format === 'json' ? 'json' : 'md';
  const fileName = `resumenest-export-${new Date().toISOString().slice(0, 10)}.${ext}`;

  if (Platform.OS === 'web') {
    await Share.share({ message: content, title: fileName });
    return { shared: true, preview: content };
  }

  try {
    const file = new File(Paths.cache, fileName);
    file.write(content);
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(file.uri, {
        mimeType: format === 'json' ? 'application/json' : 'text/markdown',
        dialogTitle: 'Export your Resumenest data',
      });
      return { shared: true, preview: content };
    }
  } catch {
    // Fallback to standard Share sheet
  }

  await Share.share({ message: content, title: fileName });
  return { shared: true, preview: content };
}
