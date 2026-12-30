import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  HomeTab: undefined;
  MyJourneyTab: undefined;
  PrepareTab: undefined;
  SettingsTab: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Auth: undefined;
  PasswordReset: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  CareerBreakForm: { breakId?: string } | undefined;
  CareerBreakDetail: { breakId: string };
  ExplanationBuilder: { initialBreakId?: string; multiSelect?: boolean } | undefined;
  InterviewPractice: { initialQuestionId?: string; breakId?: string } | undefined;
};
