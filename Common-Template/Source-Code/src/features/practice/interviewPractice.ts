import {
  CareerBreak,
  FeedbackPoint,
  InterviewQuestion,
  PracticeFeedback,
} from '../../types';
import {
  combineExplanationSections,
  generateExplanationSections,
} from '../explanation/explanationBuilder';
import { formatDateRange } from '../../utils/dateUtils';
import { getCategoryDisplayLabel } from '../categories/categories';

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'explain_gap',
    prompt: 'Can you explain this gap in your resume?',
    focus: 'Brief, calm context followed by a positive return to work.',
    tip: 'Keep the personal context concise and pivot naturally toward the role.',
  },
  {
    id: 'during_period',
    prompt: 'What did you do during this period?',
    focus: 'Share only the activities, routines, or learning you actually did.',
    tip: 'Honest, steady answers carry more credibility than overstating accomplishments.',
  },
  {
    id: 'ready_to_return',
    prompt: 'Why are you ready to return to work now?',
    focus: 'Express readiness, stability, and forward focus.',
    tip: 'A clear one-line transition reassures interviewers that the timing works.',
  },
  {
    id: 'staying_current',
    prompt: 'How did you keep your skills relevant or stay prepared?',
    focus: 'Highlight any skills, projects, reading, or transferable strengths you recorded.',
    tip: 'If you focused entirely on personal needs, it is completely okay to say so plainly.',
  },
  {
    id: 'multiple_breaks',
    prompt: 'I noticed more than one pause on your timeline. How do you view your path?',
    focus: 'Frame each pause distinctly and tie them back to your ongoing direction.',
    tip: 'Treat each period separately and avoid apologizing for your timeline.',
  },
];

export function buildDraftForQuestion(
  questionId: string,
  breaks: CareerBreak[],
  targetRole = '',
): string {
  if (breaks.length === 0) return '';

  const primary = breaks[0];
  const rolePhrase = targetRole.trim() ? ` in ${targetRole.trim()}` : '';

  if (questionId === 'explain_gap') {
    const sections = generateExplanationSections({
      breaks: [primary],
      format: 'interview_spoken',
      length: 'concise',
      tone: 'professional',
      targetRole,
    });
    return combineExplanationSections(sections);
  }

  if (questionId === 'during_period') {
    const activities = primary.activitiesAndSkills.filter(Boolean);
    const range = formatDateRange(primary.startDate, primary.endDate, primary.isOngoing);
    if (activities.length > 0) {
      return `During ${range}, I focused on ${activities.join(', ')}.`;
    }
    const label = getCategoryDisplayLabel(primary.category, primary.customCategoryLabel);
    if (primary.description.trim()) {
      return `During ${range}, my focus was ${label.toLowerCase()}. ${primary.description.trim()}`;
    }
    return `During ${range}, my primary focus was ${label.toLowerCase()}.`;
  }

  if (questionId === 'ready_to_return') {
    return primary.isOngoing
      ? `My circumstances are now ready for a return to work${rolePhrase}, and I am looking forward to contributing consistently to a team.`
      : `That chapter is complete, and I am ready to devote my full focus to my next role${rolePhrase}.`;
  }

  if (questionId === 'staying_current') {
    const activities = Array.from(
      new Set(breaks.flatMap((b) => b.activitiesAndSkills.map((a) => a.trim()).filter(Boolean))),
    );
    if (activities.length > 0) {
      return `I stayed prepared through ${activities.join(', ')}. I am ready to apply those strengths${rolePhrase}.`;
    }
    return `During my break, my main priority was personal rather than coursework. I am now ready to refocus on contributing${rolePhrase}.`;
  }

  if (questionId === 'multiple_breaks') {
    const sections = generateExplanationSections({
      breaks,
      format: 'interview_spoken',
      length: 'concise',
      tone: 'confident',
      targetRole,
    });
    return combineExplanationSections(sections);
  }

  return '';
}

const DEFENSIVE_PHRASES = [
  'sorry',
  'apologize',
  'i know it looks bad',
  'unfortunately',
  'please forgive',
  'hard to explain',
  'i failed',
  'just sitting around',
];

const OVERSHARING_CUES = [
  'diagnosis',
  'medication',
  'hospital bill',
  'lawsuit',
  'therapist',
  'divorce settlement',
  'debt',
];

/**
 * Constructive, neutral writing feedback for Clarity, Relevance, Honesty, and Conciseness.
 * Explicitly NEVER scores or judges a user based on their reason for a career break.
 */
export function evaluatePracticeAnswer(
  draft: string,
  targetRole = '',
): PracticeFeedback {
  const cleaned = draft.trim();
  const words = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const estimatedSeconds = Math.max(0, Math.round((wordCount / 140) * 60));
  const lower = cleaned.toLowerCase();

  const points: FeedbackPoint[] = [];

  // 1. Clarity
  if (wordCount === 0) {
    points.push({
      dimension: 'Clarity',
      status: 'suggestion',
      message: 'Write a short starting draft in your own words to see feedback.',
    });
  } else {
    const sentences = cleaned.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const avgWords = sentences.length > 0 ? wordCount / sentences.length : wordCount;
    if (avgWords > 32) {
      points.push({
        dimension: 'Clarity',
        status: 'suggestion',
        message: 'Consider splitting longer sentences into shorter thoughts for smoother delivery.',
      });
    } else {
      points.push({
        dimension: 'Clarity',
        status: 'strong',
        message: 'Your sentence length reads cleanly and is easy to follow aloud.',
      });
    }
  }

  // 2. Relevance
  const forwardCues = ['ready', 'return', 'focus', 'next', 'role', 'team', 'contribute', 'apply'];
  const hasForwardFocus = forwardCues.some((cue) => lower.includes(cue));
  const mentionsRole =
    targetRole.trim().length > 0 && lower.includes(targetRole.trim().toLowerCase());
  if (wordCount === 0) {
    points.push({
      dimension: 'Relevance',
      status: 'suggestion',
      message: 'End with one calm sentence about your readiness for your next role.',
    });
  } else if (hasForwardFocus || mentionsRole) {
    points.push({
      dimension: 'Relevance',
      status: 'strong',
      message: 'Your draft connects back toward your next step at work.',
    });
  } else {
    points.push({
      dimension: 'Relevance',
      status: 'suggestion',
      message: 'Add a brief closing line explaining why you are ready to step into your next role.',
    });
  }

  // 3. Honesty & Privacy (no judgment of reason!)
  const foundDefensive = DEFENSIVE_PHRASES.find((p) => lower.includes(p));
  const foundOvershare = OVERSHARING_CUES.find((p) => lower.includes(p));
  if (foundOvershare) {
    points.push({
      dimension: 'Honesty',
      status: 'suggestion',
      message: `You do not need to share private details like "${foundOvershare}" unless you want to. A brief high-level phrase is honest and professional.`,
    });
  } else if (foundDefensive) {
    points.push({
      dimension: 'Honesty',
      status: 'suggestion',
      message: `Notice the phrase "${foundDefensive}". You can stay completely honest without apologizing for your timeline.`,
    });
  } else if (wordCount > 0) {
    points.push({
      dimension: 'Honesty',
      status: 'strong',
      message: 'Your wording stays matter-of-fact and protects your personal privacy.',
    });
  } else {
    points.push({
      dimension: 'Honesty',
      status: 'suggestion',
      message: 'Share only details that are true and comfortable to say aloud.',
    });
  }

  // 4. Conciseness
  if (wordCount === 0) {
    points.push({
      dimension: 'Conciseness',
      status: 'suggestion',
      message: 'Aim for roughly 30–110 words (about 15–45 seconds spoken).',
    });
  } else if (wordCount > 130) {
    points.push({
      dimension: 'Conciseness',
      status: 'suggestion',
      message: `Your draft is ${wordCount} words (~${estimatedSeconds}s). Trimming extra detail can keep interviewers focused on your readiness.`,
    });
  } else if (wordCount < 15) {
    points.push({
      dimension: 'Conciseness',
      status: 'suggestion',
      message: 'Very brief — add one more sentence if you want to include context or readiness.',
    });
  } else {
    points.push({
      dimension: 'Conciseness',
      status: 'strong',
      message: `Good length at ${wordCount} words (~${estimatedSeconds}s spoken).`,
    });
  }

  const strongCount = points.filter((p) => p.status === 'strong').length;
  const summary =
    wordCount === 0
      ? 'Start drafting when you are ready — we only review writing clarity, never your reason for a break.'
      : strongCount === 4
        ? 'Clear, concise, and balanced. Practice reading it aloud once to make sure it sounds like you.'
        : 'Helpful draft in progress. Review the suggestions below to tighten clarity while keeping your voice.';

  return {
    points,
    wordCount,
    estimatedSeconds,
    summary,
  };
}
