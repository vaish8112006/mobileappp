import {
  AppExportBundle,
  CareerBreak,
  CareerBreakInput,
  ExplanationFormat,
  ExplanationLength,
  ExplanationTone,
  InterviewQuestion,
  PracticeDraft,
  PracticeFeedback,
  SavedExplanation,
  UserProfile,
} from '../types';
import { getAccessToken } from './supabase';

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ?? '').replace(/\/+$/, '');

export const isApiConfigured: boolean = API_BASE_URL.length > 0;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function hasAuthenticatedApiSession(): Promise<boolean> {
  return isApiConfigured && Boolean(await getAccessToken());
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  requiresAuth = true,
): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError('Backend API URL is not configured (EXPO_PUBLIC_API_BASE_URL).', 0);
  }

  const token = requiresAuth ? await getAccessToken() : null;
  if (requiresAuth && !token) {
    throw new ApiError('Sign in with Supabase to use the backend API.', 401);
  }

  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch (err) {
    throw new ApiError(
      err instanceof Error
        ? `Backend request failed: ${err.message}`
        : 'Unable to reach the backend API.',
      0,
    );
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status}).`;
    try {
      const body = (await response.json()) as {
        detail?: string | Array<{ msg?: string }>;
      };
      if (typeof body.detail === 'string') {
        detail = body.detail;
      } else if (Array.isArray(body.detail)) {
        detail = body.detail.map((item) => item.msg).filter(Boolean).join(' ');
      }
    } catch {
      // Keep the status-based message when the server response is not JSON.
    }
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const apiClient = {
  health: () => request<{ status: string; app: string }>('/health', {}, false),

  getProfile: () => request<UserProfile>('/api/v1/profile'),
  updateProfile: (
    payload: Partial<
      Pick<UserProfile, 'fullName' | 'targetRole' | 'preferredTone' | 'onboardingCompleted'>
    >,
  ) =>
    request<UserProfile>('/api/v1/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteAccount: () =>
    request<void>('/api/v1/profile', {
      method: 'DELETE',
    }),

  listCareerBreaks: () => request<CareerBreak[]>('/api/v1/career-breaks'),
  createCareerBreak: (input: CareerBreakInput) =>
    request<CareerBreak>('/api/v1/career-breaks', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateCareerBreak: (id: string, input: CareerBreakInput) =>
    request<CareerBreak>(`/api/v1/career-breaks/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  deleteCareerBreak: (id: string) =>
    request<void>(`/api/v1/career-breaks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  listExplanations: () => request<SavedExplanation[]>('/api/v1/explanations'),
  generateExplanation: (payload: {
    careerBreakIds: string[];
    format: ExplanationFormat;
    length: ExplanationLength;
    tone: ExplanationTone;
    targetRole?: string;
  }) =>
    request<{
      contextSentence: string;
      activitiesSentence: string;
      readinessSentence: string;
      transitionSentence: string;
      fullText: string;
    }>('/api/v1/explanations/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  saveExplanation: (payload: Omit<SavedExplanation, 'id' | 'createdAt' | 'updatedAt'>) => {
    const {
      careerBreakIds,
      label,
      format,
      length,
      tone,
      contextSentence,
      activitiesSentence,
      readinessSentence,
      transitionSentence,
      fullText,
    } = payload;
    return request<SavedExplanation>('/api/v1/explanations', {
      method: 'POST',
      body: JSON.stringify({
        careerBreakIds,
        label,
        format,
        length,
        tone,
        contextSentence,
        activitiesSentence,
        readinessSentence,
        transitionSentence,
        fullText,
      }),
    });
  },
  deleteExplanation: (id: string) =>
    request<void>(`/api/v1/explanations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  listPracticeQuestions: () =>
    request<InterviewQuestion[]>('/api/v1/practice/questions', {}, false),
  getPracticeFeedback: (draftAnswer: string, targetRole = '') =>
    request<PracticeFeedback>('/api/v1/practice/feedback', {
      method: 'POST',
      body: JSON.stringify({ draftAnswer, targetRole }),
    }),
  listPracticeDrafts: () => request<PracticeDraft[]>('/api/v1/practice/drafts'),
  upsertPracticeDraft: (payload: {
    questionId: string;
    careerBreakId: string | null;
    draftAnswer: string;
  }) =>
    request<PracticeDraft>('/api/v1/practice/drafts', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  exportData: () => request<AppExportBundle>('/api/v1/export'),
};
