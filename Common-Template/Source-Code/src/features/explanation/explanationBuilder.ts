import {
  CareerBreak,
  ExplanationFormat,
  ExplanationLength,
  ExplanationSections,
  ExplanationTone,
} from '../../types';
import { getCategoryMeta } from '../categories/categories';
import {
  formatDateRange,
  formatDurationLabel,
  sortBreaksChronologically,
} from '../../utils/dateUtils';

export interface ExplanationOption<T extends string> {
  id: T;
  label: string;
  description: string;
}

export const EXPLANATION_FORMATS: ExplanationOption<ExplanationFormat>[] = [
  {
    id: 'resume_gap',
    label: 'Resume Gap Note',
    description: 'Short, factual line ready for a resume or LinkedIn entry.',
  },
  {
    id: 'job_application',
    label: 'Job Application',
    description: 'Polished written response for application forms or cover notes.',
  },
  {
    id: 'interview_spoken',
    label: 'Spoken Interview',
    description: 'Natural, conversational answer you can say aloud calmly.',
  },
];

export const EXPLANATION_LENGTHS: ExplanationOption<ExplanationLength>[] = [
  {
    id: 'concise',
    label: 'Concise',
    description: 'Brief and direct (1–3 short sentences).',
  },
  {
    id: 'detailed',
    label: 'Detailed',
    description: 'Adds your saved context and activities clearly.',
  },
];

export const EXPLANATION_TONES: ExplanationOption<ExplanationTone>[] = [
  {
    id: 'professional',
    label: 'Professional',
    description: 'Neutral, poised, and workplace-ready.',
  },
  {
    id: 'simple',
    label: 'Simple',
    description: 'Plain, clear everyday wording.',
  },
  {
    id: 'confident',
    label: 'Confident',
    description: 'Calm, matter-of-fact, and forward-looking.',
  },
  {
    id: 'warm',
    label: 'Warm',
    description: 'Approachable and personable without oversharing.',
  },
];

function joinNatural(items: string[]): string {
  const cleaned = items.map((s) => s.trim()).filter(Boolean);
  if (cleaned.length === 0) return '';
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} and ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(', ')}, and ${cleaned[cleaned.length - 1]}`;
}

function ensureSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function describeSingleBreakContext(entry: CareerBreak): string {
  const range = formatDateRange(entry.startDate, entry.endDate, entry.isOngoing);
  const duration = formatDurationLabel(entry.startDate, entry.endDate, entry.isOngoing);
  const meta = getCategoryMeta(entry.category);
  const custom = entry.customCategoryLabel.trim();

  let reasonPhrase = '';
  if (entry.category === 'other' && custom) {
    reasonPhrase = custom;
  } else if (meta) {
    reasonPhrase = meta.professionalPhrase;
  } else if (custom) {
    reasonPhrase = custom;
  }

  const durationText = duration ? ` (${duration})` : '';
  if (reasonPhrase) {
    return `${range}${durationText}: ${reasonPhrase}`;
  }
  return `${range}${durationText}: a career break`;
}

function buildContextSentence(
  breaks: CareerBreak[],
  format: ExplanationFormat,
  tone: ExplanationTone,
  length: ExplanationLength,
): string {
  const sorted = sortBreaksChronologically(breaks, 'asc');
  const isMultiple = sorted.length > 1;

  if (!isMultiple) {
    const b = sorted[0];
    const range = formatDateRange(b.startDate, b.endDate, b.isOngoing);
    const duration = formatDurationLabel(b.startDate, b.endDate, b.isOngoing);
    const meta = getCategoryMeta(b.category);
    const custom = b.customCategoryLabel.trim();
    const userDesc = b.description.trim();

    let reasonClause = '';
    if (b.category === 'other' && custom) {
      reasonClause = ` for ${custom}`;
    } else if (meta) {
      reasonClause = ` for ${meta.professionalPhrase}`;
    } else if (custom) {
      reasonClause = ` for ${custom}`;
    }

    const durationClause = duration && length === 'detailed' ? ` (${duration})` : '';

    if (format === 'resume_gap') {
      const base = `${range}${durationClause} — ${
        reasonClause ? reasonClause.replace(/^ for /, '') : 'Career break'
      }`;
      const formatted = base.charAt(0).toUpperCase() + base.slice(1);
      if (length === 'detailed' && userDesc) {
        return ensureSentence(`${formatted}. ${userDesc}`);
      }
      return ensureSentence(formatted);
    }

    const opener =
      format === 'job_application'
        ? tone === 'simple'
          ? `I took a break from work${reasonClause} during ${range}${durationClause}.`
          : tone === 'warm'
            ? `I stepped away from work${reasonClause} during ${range}${durationClause}.`
            : tone === 'confident'
              ? `My career break${reasonClause} spanned ${range}${durationClause}.`
              : `During ${range}${durationClause}, I took a career break${reasonClause}.`
        : tone === 'simple'
          ? `From ${range}${durationClause}, I took time away from work${reasonClause}.`
          : tone === 'warm'
            ? `Between ${range}${durationClause}, I stepped back for a period${reasonClause}.`
            : tone === 'confident'
              ? `During ${range}${durationClause}, I took a pause${reasonClause}.`
              : `From ${range}${durationClause}, I took a career break${reasonClause}.`;

    if (length === 'detailed' && userDesc) {
      return `${opener} ${ensureSentence(userDesc)}`;
    }
    return opener;
  }

  // Multiple career breaks — distinguish each period cleanly without merging dates
  const periodSummaries = sorted.map((b) => describeSingleBreakContext(b));
  if (format === 'resume_gap') {
    return ensureSentence(`Separate career breaks — ${periodSummaries.join('; ')}`);
  }
  if (format === 'job_application') {
    return `My career-break history includes ${sorted.length} separate periods: ${joinNatural(periodSummaries)}.`;
  }

  const intro =
    tone === 'simple'
      ? `I have ${sorted.length} separate career breaks on my timeline:`
      : tone === 'warm'
        ? `My timeline includes ${sorted.length} distinct career breaks:`
        : tone === 'confident'
          ? `Across my career, I have ${sorted.length} distinct breaks on my timeline:`
          : `My career timeline includes ${sorted.length} separate career breaks:`;

  return `${intro} ${joinNatural(periodSummaries)}.`;
}

function buildActivitiesSentence(
  breaks: CareerBreak[],
  length: ExplanationLength,
): string {
  const allActivities = Array.from(
    new Set(breaks.flatMap((b) => b.activitiesAndSkills.map((a) => a.trim()).filter(Boolean))),
  );
  const detailedNotes = breaks
    .map((b) => b.description.trim())
    .filter(Boolean);

  if (allActivities.length === 0) {
    if (breaks.length > 1 && length === 'detailed' && detailedNotes.length > 0) {
      return ensureSentence(detailedNotes.join(' '));
    }
    // Never invent activities the user did not provide
    return '';
  }

  const list = joinNatural(allActivities);
  const periodReference = breaks.length > 1 ? 'these periods' : 'this period';
  return `During ${periodReference}, I spent time on ${list}.`;
}

function buildReadinessSentence(
  targetRole: string,
  length: ExplanationLength,
): string {
  if (length === 'concise') {
    return '';
  }

  const role = targetRole.trim();
  return role ? `I am targeting ${role} roles.` : '';
}

function buildTransitionSentence(
  format: ExplanationFormat,
  tone: ExplanationTone,
): string {
  if (format === 'resume_gap') {
    if (tone === 'simple') {
      return 'I look forward to my next work opportunity.';
    }
    if (tone === 'warm') {
      return 'I am looking forward to the next chapter in my work journey.';
    }
    if (tone === 'confident') {
      return 'I look forward to discussing my next opportunity.';
    }
    return 'Looking ahead to my next work opportunity.';
  }
  if (format === 'job_application') {
    if (tone === 'simple') {
      return 'I look forward to my next work opportunity.';
    }
    if (tone === 'warm') {
      return 'I welcome the chance to discuss my next steps.';
    }
    if (tone === 'confident') {
      return 'I look forward to discussing my next opportunity.';
    }
    return 'I welcome the opportunity to discuss my next steps.';
  }

  if (tone === 'simple') {
    return 'I look forward to my next work opportunity.';
  }
  if (tone === 'warm') {
    return 'I am looking forward to the next chapter in my work journey.';
  }
  if (tone === 'confident') {
    return 'I look forward to discussing my next opportunity.';
  }
  return 'I look forward to discussing my next work opportunity.';
}

export function generateExplanationSections(params: {
  breaks: CareerBreak[];
  format: ExplanationFormat;
  length: ExplanationLength;
  tone: ExplanationTone;
  targetRole?: string;
}): ExplanationSections {
  const { breaks, format, length, tone, targetRole = '' } = params;
  if (breaks.length === 0) {
    return {
      contextSentence: '',
      activitiesSentence: '',
      readinessSentence: '',
      transitionSentence: '',
    };
  }

  return {
    contextSentence: buildContextSentence(breaks, format, tone, length),
    activitiesSentence: buildActivitiesSentence(breaks, length),
    readinessSentence: buildReadinessSentence(targetRole, length),
    transitionSentence: buildTransitionSentence(format, tone),
  };
}

export function combineExplanationSections(sections: ExplanationSections): string {
  return [
    sections.contextSentence,
    sections.activitiesSentence,
    sections.readinessSentence,
    sections.transitionSentence,
  ]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ');
}
