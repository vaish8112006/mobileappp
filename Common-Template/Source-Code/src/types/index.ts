export type CareerBreakCategoryId =
  | 'family_responsibilities'
  | 'health_wellbeing'
  | 'education_upskilling'
  | 'job_search'
  | 'relocation'
  | 'travel_projects'
  | 'caregiving'
  | 'other';

export type ExplanationFormat =
  | 'resume_gap'
  | 'job_application'
  | 'interview_spoken';

export type ExplanationLength = 'concise' | 'detailed';

export type ExplanationTone =
  | 'professional'
  | 'simple'
  | 'confident'
  | 'warm';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  targetRole: string;
  preferredTone: ExplanationTone;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CareerBreak {
  id: string;
  userId?: string;
  title: string;
  /** ISO date string YYYY-MM-DD */
  startDate: string;
  /** ISO date string YYYY-MM-DD, or null when ongoing */
  endDate: string | null;
  isOngoing: boolean;
  category: CareerBreakCategoryId | null;
  customCategoryLabel: string;
  description: string;
  activitiesAndSkills: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CareerBreakInput {
  title: string;
  startDate: string;
  endDate: string | null;
  isOngoing: boolean;
  category: CareerBreakCategoryId | null;
  customCategoryLabel: string;
  description: string;
  activitiesAndSkills: string[];
  notes: string;
}

export interface ExplanationSections {
  contextSentence: string;
  activitiesSentence: string;
  readinessSentence: string;
  transitionSentence: string;
}

export interface SavedExplanation {
  id: string;
  userId?: string;
  careerBreakIds: string[];
  label: string;
  format: ExplanationFormat;
  length: ExplanationLength;
  tone: ExplanationTone;
  contextSentence: string;
  activitiesSentence: string;
  readinessSentence: string;
  transitionSentence: string;
  fullText: string;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewQuestion {
  id: string;
  prompt: string;
  focus: string;
  tip: string;
}

export interface PracticeDraft {
  id: string;
  questionId: string;
  careerBreakId: string | null;
  draftAnswer: string;
  updatedAt: string;
}

export interface FeedbackPoint {
  dimension: 'Clarity' | 'Relevance' | 'Honesty' | 'Conciseness';
  status: 'strong' | 'suggestion';
  message: string;
}

export interface PracticeFeedback {
  points: FeedbackPoint[];
  wordCount: number;
  estimatedSeconds: number;
  summary: string;
}

export type AuthMode = 'local' | 'supabase';

export interface TimelineRelation {
  breakAId: string;
  breakBId: string;
  type: 'overlapping' | 'adjacent';
  description: string;
}

export interface AppExportBundle {
  app: 'Resumenest';
  exportedAt: string;
  profile: {
    fullName: string;
    targetRole: string;
    preferredTone: ExplanationTone;
    email: string;
  } | null;
  careerBreaks: CareerBreak[];
  savedExplanations: SavedExplanation[];
  practiceDrafts: PracticeDraft[];
}
