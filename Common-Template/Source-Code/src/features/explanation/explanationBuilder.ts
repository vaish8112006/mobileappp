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
  return `${range}${durationText}: a planned career break`;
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
      tone === 'simple'
        ? `From ${range}${durationClause}, I took time away from work${reasonClause}.`
        : tone === 'warm'
          ? `Between ${range}${durationClause}, I stepped back for a period${reasonClause}.`
          : tone === 'confident'
            ? `During ${range}${durationClause}, I took a planned pause${reasonClause}.`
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

  const intro =
    tone === 'simple'
      ? `I have ${sorted.length} separate career breaks on my timeline:`
      : tone === 'warm'
        ? `My timeline includes ${sorted.length} distinct pauses:`
        : tone === 'confident'
          ? `Across my career, I planned ${sorted.length} distinct breaks:`
          : `My career timeline reflects ${sorted.length} separate periods away from full-time work:`;

  return `${intro} ${joinNatural(periodSummaries)}.`;
}

function buildActivitiesSentence(
  breaks: CareerBreak[],
  length: ExplanationLength,
  tone: ExplanationTone,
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
  if (tone === 'simple') {
    return `During that time, I spent time on ${list}.`;
  }
  if (tone === 'warm') {
    return `Along the way, I stayed engaged through ${list}.`;
  }
  if (tone === 'confident') {
    return `I used this period constructively to focus on ${list}.`;
  }
  return `During this period, I engaged in ${list}.`;
}

function buildReadinessSentence(
  breaks: CareerBreak[],
  targetRole: string,
  format: ExplanationFormat,
  length: ExplanationLength,
  tone: ExplanationTone,
): string {
  const allActivities = Array.from(
    new Set(breaks.flatMap((b) => b.activitiesAndSkills.map((a) => a.trim()).filter(Boolean))),
  );
  const hasOngoing = breaks.some((b) => b.isOngoing);
  const roleClause = targetRole.trim() ? ` as I pursue ${targetRole.trim()} roles` : '';

  if (format === 'resume_gap' && length === 'concise') {
    return '';
  }

  if (allActivities.length > 0) {
    if (tone === 'simple') {
      return `That experience kept me prepared${roleClause}.`;
    }
    if (tone === 'warm') {
      return `Those experiences helped me stay connected and grounded${roleClause}.`;
    }
    if (tone === 'confident') {
      return `That focus leaves me prepared to contribute${roleClause}.`;
    }
    return `This time helped me stay current and prepared${roleClause}.`;
  }

  if (hasOngoing) {
    return length === 'detailed'
      ? `I am now exploring my next opportunity${roleClause}.`
      : '';
  }

  if (length === 'detailed' || format === 'interview_spoken') {
    return tone === 'simple'
      ? `With that period behind me, I am ready to focus on work${roleClause}.`
      : tone === 'warm'
        ? `I feel glad to have addressed that chapter and I am ready to refocus on work${roleClause}.`
        : tone === 'confident'
          ? `That chapter is complete, and my focus is fully on my next role${roleClause}.`
          : `With that period resolved, I am ready to devote my full focus to my next role${roleClause}.`;
  }

  return '';
}

function buildTransitionSentence(
  breaks: CareerBreak[],
  targetRole: string,
  format: ExplanationFormat,
  tone: ExplanationTone,
): string {
  const hasOngoing = breaks.some((b) => b.isOngoing);
  const rolePhrase = targetRole.trim() ? ` in ${targetRole.trim()}` : '';

  if (format === 'resume_gap') {
    return hasOngoing
      ? ensureSentence(`Currently preparing to return to work${rolePhrase}`)
      : ensureSentence(`Ready to return to full-time work${rolePhrase}`);
  }

  if (format === 'interview_spoken') {
    if (tone === 'simple') {
      return hasOngoing
        ? `I am now ready to step back into a role${rolePhrase} and contribute consistently.`
        : `I am excited to return to work${rolePhrase} and bring steady focus to the team.`;
    }
    if (tone === 'warm') {
      return hasOngoing
        ? `I am looking forward to stepping into my next chapter${rolePhrase} and contributing thoughtfully.`
        : `I am genuinely looking forward to returning${rolePhrase} and collaborating with a team again.`;
    }
    if (tone === 'confident') {
      return hasOngoing
        ? `I am ready to step into my next role${rolePhrase} and deliver reliable results.`
        : `I am ready to re-enter the workforce${rolePhrase} with clear direction and full commitment.`;
    }
    return hasOngoing
      ? `I am actively preparing to return to a role${rolePhrase} where I can contribute reliably.`
      : `I am now focused on returning to work${rolePhrase} and contributing consistently to a team.`;
  }

  // job_application
  if (tone === 'simple') {
    return `I am ready to return to work${rolePhrase} and focus on doing a great job.`;
  }
  if (tone === 'warm') {
    return `I am looking forward to bringing my focus and commitment back to work${rolePhrase}.`;
  }
  if (tone === 'confident') {
    return `I am fully focused on my next opportunity${rolePhrase} and ready to make a strong contribution.`;
  }
  return `I am prepared and motivated to step into my next opportunity${rolePhrase}.`;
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
    activitiesSentence: buildActivitiesSentence(breaks, length, tone),
    readinessSentence: buildReadinessSentence(breaks, targetRole, format, length, tone),
    transitionSentence: buildTransitionSentence(breaks, targetRole, format, tone),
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
