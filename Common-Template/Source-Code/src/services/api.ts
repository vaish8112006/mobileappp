import { CareerBreak, CareerBreakInput, ExplanationFormat, ExplanationLength, ExplanationTone, SavedExplanation, UserProfile } from '../types';
import { getAccessToken } from './supabase';

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ?? '').replace(/\/+$/, '');

export const isApiConfigured: boolean = API_BASE_URL.length > 0;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError('Backend API URL is not configured (EXPO_PUBLIC_API_BASE_URL).', 0);
  }
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body?.detail) detail = body.detail;
    } catch {
      // keep default message
    }
    throw new ApiError(detail, res.status);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const apiClient = {
  health: () => request<{ status: string; app: string }>('/health'),

  getProfile: () => request<UserProfile>('/api/v1/profile'),
  updateProfile: (payload: Partial<Pick<UserProfile, 'fullName' | 'targetRole' | 'preferredTone' | 'onboardingCompleted'>>) =>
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
  updateCareerBreak: (id: string, input: Partial<CareerBreakInput>) =>
    request<CareerBreak>(`/api/v1/career-breaks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  deleteCareerBreak: (id: string) =>
    request<void>(`/api/v1/career-breaks/${id}`, {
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
};
