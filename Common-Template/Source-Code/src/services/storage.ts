import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CareerBreak,
  PracticeDraft,
  SavedExplanation,
  UserProfile,
} from '../types';

const KEYS = {
  onboarding: '@resumenest/onboarding_completed',
  profile: '@resumenest/profile',
  careerBreaks: '@resumenest/career_breaks',
  explanations: '@resumenest/saved_explanations',
  practiceDrafts: '@resumenest/practice_drafts',
} as const;

export interface PersistedAppData {
  onboardingCompleted: boolean;
  profile: UserProfile | null;
  careerBreaks: CareerBreak[];
  savedExplanations: SavedExplanation[];
  practiceDrafts: PracticeDraft[];
}

export const EMPTY_APP_DATA: PersistedAppData = {
  onboardingCompleted: false,
  profile: null,
  careerBreaks: [],
  savedExplanations: [],
  practiceDrafts: [],
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function loadPersistedData(): Promise<PersistedAppData> {
  const [onboardingCompleted, profile, careerBreaks, savedExplanations, practiceDrafts] =
    await Promise.all([
      readJson<boolean>(KEYS.onboarding, false),
      readJson<UserProfile | null>(KEYS.profile, null),
      readJson<CareerBreak[]>(KEYS.careerBreaks, []),
      readJson<SavedExplanation[]>(KEYS.explanations, []),
      readJson<PracticeDraft[]>(KEYS.practiceDrafts, []),
    ]);

  return {
    onboardingCompleted,
    profile,
    careerBreaks,
    savedExplanations,
    practiceDrafts,
  };
}

export async function saveOnboardingCompleted(completed: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.onboarding, JSON.stringify(completed));
}

export async function saveProfile(profile: UserProfile | null): Promise<void> {
  if (!profile) {
    await AsyncStorage.removeItem(KEYS.profile);
    return;
  }
  await AsyncStorage.setItem(KEYS.profile, JSON.stringify(profile));
}

export async function saveCareerBreaks(items: CareerBreak[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.careerBreaks, JSON.stringify(items));
}

export async function saveExplanations(items: SavedExplanation[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.explanations, JSON.stringify(items));
}

export async function savePracticeDrafts(items: PracticeDraft[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.practiceDrafts, JSON.stringify(items));
}

export async function clearAllLocalData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
