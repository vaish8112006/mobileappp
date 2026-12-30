import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AppExportBundle,
  CareerBreak,
  CareerBreakInput,
  ExplanationTone,
  PracticeDraft,
  SavedExplanation,
  UserProfile,
} from '../types';
import {
  clearAllLocalData,
  loadPersistedData,
  saveCareerBreaks,
  saveExplanations,
  saveOnboardingCompleted,
  savePracticeDrafts,
  saveProfile,
} from '../services/storage';
import { apiClient, hasAuthenticatedApiSession } from '../services/api';
import {
  deleteSupabaseAccount,
  getSupabaseClient,
  isSupabaseConfigured,
  sendPasswordReset,
  signInWithEmail,
  signOutFromSupabase,
  signUpWithEmail,
} from '../services/supabase';
import { sortBreaksChronologically } from '../utils/dateUtils';
import { createId } from '../utils/id';

interface AppContextValue {
  hydrated: boolean;
  loadError: string | null;
  onboardingCompleted: boolean;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
  careerBreaks: CareerBreak[];
  savedExplanations: SavedExplanation[];
  practiceDrafts: PracticeDraft[];
  completeOnboarding: () => Promise<void>;
  refreshData: () => Promise<void>;
  signUp: (params: { email: string; password: string; fullName: string }) => Promise<{ needsEmailConfirmation: boolean }>;
  signIn: (params: { email: string; password: string }) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  continueLocally: (fullName?: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'targetRole' | 'preferredTone'>>) => Promise<void>;
  addCareerBreak: (input: CareerBreakInput) => Promise<CareerBreak>;
  updateCareerBreak: (id: string, input: CareerBreakInput) => Promise<void>;
  deleteCareerBreak: (id: string) => Promise<void>;
  saveExplanation: (item: Omit<SavedExplanation, 'id' | 'createdAt' | 'updatedAt'>) => Promise<SavedExplanation>;
  deleteExplanation: (id: string) => Promise<void>;
  upsertPracticeDraft: (questionId: string, careerBreakId: string | null, draftAnswer: string) => Promise<void>;
  buildExportBundle: () => AppExportBundle;
  deleteAccountAndData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

async function loadBackendSnapshot() {
  const [profile, careerBreaks, savedExplanations, practiceDrafts] = await Promise.all([
    apiClient.getProfile(),
    apiClient.listCareerBreaks(),
    apiClient.listExplanations(),
    apiClient.listPracticeDrafts(),
  ]);
  return { profile, careerBreaks, savedExplanations, practiceDrafts };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [careerBreaks, setCareerBreaks] = useState<CareerBreak[]>([]);
  const [savedExplanations, setSavedExplanations] = useState<SavedExplanation[]>([]);
  const [practiceDrafts, setPracticeDrafts] = useState<PracticeDraft[]>([]);

  const hydrate = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await loadPersistedData();
      const client = getSupabaseClient();
      let sessionUser: Awaited<ReturnType<NonNullable<typeof client>['auth']['getUser']>>['data']['user'] | null = null;
      if (client) {
        const { data: sessionData } = await client.auth.getSession();
        sessionUser = sessionData.session?.user ?? null;
      }

      if (await hasAuthenticatedApiSession()) {
        setOnboardingCompleted(false);
        setProfile(null);
        setCareerBreaks([]);
        setSavedExplanations([]);
        setPracticeDrafts([]);
        const remote = await loadBackendSnapshot();
        setProfile(remote.profile);
        setOnboardingCompleted(remote.profile.onboardingCompleted);
        setCareerBreaks(sortBreaksChronologically(remote.careerBreaks, 'asc'));
        setSavedExplanations(remote.savedExplanations);
        setPracticeDrafts(remote.practiceDrafts);
        return;
      }

      setOnboardingCompleted(data.onboardingCompleted);
      setProfile(data.profile);
      setCareerBreaks(sortBreaksChronologically(data.careerBreaks, 'asc'));
      setSavedExplanations(data.savedExplanations);
      setPracticeDrafts(data.practiceDrafts);

      if (sessionUser && !data.profile) {
        const now = new Date().toISOString();
        const hydratedProfile: UserProfile = {
          id: sessionUser.id,
          email: sessionUser.email ?? '',
          fullName:
            typeof sessionUser.user_metadata?.full_name === 'string'
              ? sessionUser.user_metadata.full_name
              : '',
          targetRole: '',
          preferredTone: 'professional',
          onboardingCompleted: data.onboardingCompleted,
          createdAt: now,
          updatedAt: now,
        };
        setProfile(hydratedProfile);
        await saveProfile(hydratedProfile);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load saved data.');
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const completeOnboarding = useCallback(async () => {
    const remoteSession = await hasAuthenticatedApiSession();
    if (remoteSession) {
      await apiClient.updateProfile({ onboardingCompleted: true });
    }
    setOnboardingCompleted(true);
    if (!remoteSession) {
      await saveOnboardingCompleted(true);
    }
    if (profile) {
      const updated: UserProfile = {
        ...profile,
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      };
      setProfile(updated);
      if (!remoteSession) {
        await saveProfile(updated);
      }
    }
  }, [profile]);

  const signUp = useCallback(
    async (params: { email: string; password: string; fullName: string }) => {
      const result = await signUpWithEmail(params);
      if (!result.needsEmailConfirmation) {
        const remoteSession = await hasAuthenticatedApiSession();
        const now = new Date().toISOString();
        const newProfile: UserProfile = {
          id: result.userId,
          email: result.email,
          fullName: params.fullName.trim(),
          targetRole: '',
          preferredTone: 'professional',
          onboardingCompleted: true,
          createdAt: now,
          updatedAt: now,
        };
        if (remoteSession) {
          await apiClient.updateProfile({
            fullName: newProfile.fullName,
            onboardingCompleted: true,
          });
          const remote = await loadBackendSnapshot();
          setProfile({ ...remote.profile, email: result.email });
          setOnboardingCompleted(remote.profile.onboardingCompleted);
          setCareerBreaks(sortBreaksChronologically(remote.careerBreaks, 'asc'));
          setSavedExplanations(remote.savedExplanations);
          setPracticeDrafts(remote.practiceDrafts);
          return { needsEmailConfirmation: result.needsEmailConfirmation };
        }
        setProfile(newProfile);
        setOnboardingCompleted(true);
        await Promise.all([saveProfile(newProfile), saveOnboardingCompleted(true)]);
      }
      return { needsEmailConfirmation: result.needsEmailConfirmation };
    },
    [],
  );

  const signIn = useCallback(
    async (params: { email: string; password: string }) => {
      const result = await signInWithEmail(params);
      if (await hasAuthenticatedApiSession()) {
        const existingProfile = await apiClient.getProfile();
        const remoteProfile = await apiClient.updateProfile({
          fullName: existingProfile.fullName || result.fullName,
          onboardingCompleted: true,
        });
        const remote = await loadBackendSnapshot();
        setProfile({ ...remote.profile, email: result.email });
        setOnboardingCompleted(remoteProfile.onboardingCompleted);
        setCareerBreaks(sortBreaksChronologically(remote.careerBreaks, 'asc'));
        setSavedExplanations(remote.savedExplanations);
        setPracticeDrafts(remote.practiceDrafts);
        return;
      }

      const now = new Date().toISOString();
      const nextProfile: UserProfile = {
        id: result.userId,
        email: result.email,
        fullName: result.fullName,
        targetRole: profile?.targetRole ?? '',
        preferredTone: profile?.preferredTone ?? 'professional',
        onboardingCompleted: true,
        createdAt: profile?.createdAt ?? now,
        updatedAt: now,
      };
      setProfile(nextProfile);
      setOnboardingCompleted(true);
      await Promise.all([saveProfile(nextProfile), saveOnboardingCompleted(true)]);
    },
    [profile],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordReset(email);
  }, []);

  const continueLocally = useCallback(async (fullName = '') => {
    if (isSupabaseConfigured) {
      await signOutFromSupabase('local');
    }
    const data = await loadPersistedData();
    const now = new Date().toISOString();
    const localProfile: UserProfile = {
      id: createId('local_user'),
      email: '',
      fullName: fullName.trim(),
      targetRole: '',
      preferredTone: 'professional',
      onboardingCompleted: true,
      createdAt: now,
      updatedAt: now,
    };
    setCareerBreaks(sortBreaksChronologically(data.careerBreaks, 'asc'));
    setSavedExplanations(data.savedExplanations);
    setPracticeDrafts(data.practiceDrafts);
    setProfile(localProfile);
    setOnboardingCompleted(true);
    await Promise.all([saveProfile(localProfile), saveOnboardingCompleted(true)]);
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      await signOutFromSupabase();
    }
    setProfile(null);
    setCareerBreaks([]);
    setSavedExplanations([]);
    setPracticeDrafts([]);
    await saveProfile(null);
  }, []);

  const updateProfile = useCallback(
    async (
      patch: Partial<Pick<UserProfile, 'fullName' | 'targetRole' | 'preferredTone'>>,
    ) => {
      if (!profile) return;
      const remoteSession = await hasAuthenticatedApiSession();
      const updated: UserProfile = remoteSession
        ? { ...(await apiClient.updateProfile(patch)), email: profile.email }
        : {
            ...profile,
            ...patch,
            updatedAt: new Date().toISOString(),
          };
      setProfile(updated);
      if (!remoteSession) {
        await saveProfile(updated);
      }
    },
    [profile],
  );

  const addCareerBreak = useCallback(
    async (input: CareerBreakInput): Promise<CareerBreak> => {
      const remoteSession = await hasAuthenticatedApiSession();
      const now = new Date().toISOString();
      const entry: CareerBreak = remoteSession
        ? await apiClient.createCareerBreak(input)
        : {
            id: createId('brk'),
            userId: profile?.id,
            title: input.title.trim(),
            startDate: input.startDate,
            endDate: input.isOngoing ? null : input.endDate,
            isOngoing: input.isOngoing,
            category: input.category,
            customCategoryLabel: input.customCategoryLabel.trim(),
            description: input.description.trim(),
            activitiesAndSkills: input.activitiesAndSkills.map((a) => a.trim()).filter(Boolean),
            notes: input.notes.trim(),
            createdAt: now,
            updatedAt: now,
          };
      const next = sortBreaksChronologically([...careerBreaks, entry], 'asc');
      setCareerBreaks(next);
      if (!remoteSession) {
        await saveCareerBreaks(next);
      }
      return entry;
    },
    [careerBreaks, profile?.id],
  );

  const updateCareerBreak = useCallback(
    async (id: string, input: CareerBreakInput) => {
      const existingEntry = careerBreaks.find((item) => item.id === id);
      if (!existingEntry) return;
      const remoteSession = await hasAuthenticatedApiSession();
      const now = new Date().toISOString();
      const updatedEntry: CareerBreak = remoteSession
        ? await apiClient.updateCareerBreak(id, input)
        : {
            ...existingEntry,
            title: input.title.trim(),
            startDate: input.startDate,
            endDate: input.isOngoing ? null : input.endDate,
            isOngoing: input.isOngoing,
            category: input.category,
            customCategoryLabel: input.customCategoryLabel.trim(),
            description: input.description.trim(),
            activitiesAndSkills: input.activitiesAndSkills.map((a) => a.trim()).filter(Boolean),
            notes: input.notes.trim(),
            updatedAt: now,
          };
      const next = sortBreaksChronologically(
        careerBreaks.map((item) => (item.id === id ? updatedEntry : item)),
        'asc',
      );
      setCareerBreaks(next);
      if (!remoteSession) {
        await saveCareerBreaks(next);
      }
    },
    [careerBreaks],
  );

  const deleteCareerBreak = useCallback(
    async (id: string) => {
      const remoteSession = await hasAuthenticatedApiSession();
      if (remoteSession) {
        await apiClient.deleteCareerBreak(id);
      }
      const nextBreaks = careerBreaks.filter((item) => item.id !== id);
      const nextExplanations = savedExplanations
        .map((exp) => ({
          ...exp,
          careerBreakIds: exp.careerBreakIds.filter((bid) => bid !== id),
        }))
        .filter((exp) => exp.careerBreakIds.length > 0);
      const nextDrafts = practiceDrafts.map((d) =>
        d.careerBreakId === id ? { ...d, careerBreakId: null } : d,
      );
      setCareerBreaks(nextBreaks);
      setSavedExplanations(nextExplanations);
      setPracticeDrafts(nextDrafts);
      if (!remoteSession) {
        await Promise.all([
          saveCareerBreaks(nextBreaks),
          saveExplanations(nextExplanations),
          savePracticeDrafts(nextDrafts),
        ]);
      }
    },
    [careerBreaks, savedExplanations, practiceDrafts],
  );

  const saveExplanation = useCallback(
    async (
      item: Omit<SavedExplanation, 'id' | 'createdAt' | 'updatedAt'>,
    ): Promise<SavedExplanation> => {
      const remoteSession = await hasAuthenticatedApiSession();
      const now = new Date().toISOString();
      const saved: SavedExplanation = remoteSession
        ? await apiClient.saveExplanation(item)
        : {
            ...item,
            id: createId('exp'),
            userId: profile?.id,
            createdAt: now,
            updatedAt: now,
          };
      const next = [saved, ...savedExplanations];
      setSavedExplanations(next);
      if (!remoteSession) {
        await saveExplanations(next);
      }
      return saved;
    },
    [savedExplanations, profile?.id],
  );

  const deleteExplanation = useCallback(
    async (id: string) => {
      const remoteSession = await hasAuthenticatedApiSession();
      if (remoteSession) {
        await apiClient.deleteExplanation(id);
      }
      const next = savedExplanations.filter((item) => item.id !== id);
      setSavedExplanations(next);
      if (!remoteSession) {
        await saveExplanations(next);
      }
    },
    [savedExplanations],
  );

  const upsertPracticeDraft = useCallback(
    async (questionId: string, careerBreakId: string | null, draftAnswer: string) => {
      const remoteSession = await hasAuthenticatedApiSession();
      const remoteDraft = remoteSession
        ? await apiClient.upsertPracticeDraft({ questionId, careerBreakId, draftAnswer })
        : null;
      const now = new Date().toISOString();
      const existing = practiceDrafts.find(
        (d) => d.questionId === questionId && d.careerBreakId === careerBreakId,
      );
      const updatedDraft: PracticeDraft = remoteDraft ?? {
        id: existing?.id ?? createId('drf'),
        questionId,
        careerBreakId,
        draftAnswer,
        updatedAt: now,
      };
      const next = existing
        ? practiceDrafts.map((d) =>
            d.questionId === questionId && d.careerBreakId === careerBreakId
              ? updatedDraft
              : d,
          )
        : [...practiceDrafts, updatedDraft];
      setPracticeDrafts(next);
      if (!remoteSession) {
        await savePracticeDrafts(next);
      }
    },
    [practiceDrafts],
  );

  const buildExportBundle = useCallback((): AppExportBundle => {
    return {
      app: 'Resumenest',
      exportedAt: new Date().toISOString(),
      profile: profile
        ? {
            fullName: profile.fullName,
            targetRole: profile.targetRole,
            preferredTone: profile.preferredTone as ExplanationTone,
            email: profile.email,
          }
        : null,
      careerBreaks,
      savedExplanations,
      practiceDrafts,
    };
  }, [profile, careerBreaks, savedExplanations, practiceDrafts]);

  const deleteAccountAndData = useCallback(async () => {
    const remoteSession = await hasAuthenticatedApiSession();
    if (remoteSession) {
      await apiClient.deleteAccount();
      await signOutFromSupabase('local');
    } else if (isSupabaseConfigured && profile?.email) {
      await deleteSupabaseAccount();
      await signOutFromSupabase('local');
    }
    await clearAllLocalData();
    setOnboardingCompleted(false);
    setProfile(null);
    setCareerBreaks([]);
    setSavedExplanations([]);
    setPracticeDrafts([]);
  }, [profile?.email]);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      loadError,
      onboardingCompleted,
      profile,
      isAuthenticated: profile !== null,
      supabaseConfigured: isSupabaseConfigured,
      careerBreaks,
      savedExplanations,
      practiceDrafts,
      completeOnboarding,
      refreshData: hydrate,
      signUp,
      signIn,
      requestPasswordReset,
      continueLocally,
      signOut,
      updateProfile,
      addCareerBreak,
      updateCareerBreak,
      deleteCareerBreak,
      saveExplanation,
      deleteExplanation,
      upsertPracticeDraft,
      buildExportBundle,
      deleteAccountAndData,
    }),
    [
      hydrated,
      loadError,
      onboardingCompleted,
      profile,
      careerBreaks,
      savedExplanations,
      practiceDrafts,
      completeOnboarding,
      hydrate,
      signUp,
      signIn,
      requestPasswordReset,
      continueLocally,
      signOut,
      updateProfile,
      addCareerBreak,
      updateCareerBreak,
      deleteCareerBreak,
      saveExplanation,
      deleteExplanation,
      upsertPracticeDraft,
      buildExportBundle,
      deleteAccountAndData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider.');
  }
  return ctx;
}
