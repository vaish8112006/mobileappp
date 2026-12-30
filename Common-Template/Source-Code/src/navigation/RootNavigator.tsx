import React from 'react';
import { Linking } from 'react-native';
import { LinkingOptions, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '../theme/tokens';
import { MainTabParamList, RootStackParamList } from './types';

import { SplashScreen } from '../screens/SplashScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { AuthScreen } from '../screens/AuthScreen';
import { PasswordResetScreen } from '../screens/PasswordResetScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { MyJourneyScreen } from '../screens/MyJourneyScreen';
import { PrepareScreen } from '../screens/PrepareScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { CareerBreakFormScreen } from '../screens/CareerBreakFormScreen';
import { CareerBreakDetailScreen } from '../screens/CareerBreakDetailScreen';
import { ExplanationBuilderScreen } from '../screens/ExplanationBuilderScreen';
import { InterviewPracticeScreen } from '../screens/InterviewPracticeScreen';
import {
  isPasswordRecoveryUrl,
  rememberPasswordRecoveryUrl,
} from '../services/passwordRecovery';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['resumenest://'],
  config: {
    screens: {
      PasswordReset: 'reset-password',
    },
  },
  async getInitialURL() {
    const url = await Linking.getInitialURL();
    if (url && isPasswordRecoveryUrl(url)) {
      rememberPasswordRecoveryUrl(url);
    }
    return url;
  },
  subscribe(listener) {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (isPasswordRecoveryUrl(url)) {
        rememberPasswordRecoveryUrl(url);
      }
      listener(url);
    });
    return () => subscription.remove();
  },
};

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          ...typography.caption,
          fontSize: 12,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'HomeTab') {
            icon = focused ? 'home' : 'home-outline';
          } else if (route.name === 'MyJourneyTab') {
            icon = focused ? 'git-commit' : 'git-commit-outline';
          } else if (route.name === 'PrepareTab') {
            icon = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'SettingsTab') {
            icon = focused ? 'settings' : 'settings-outline';
          }
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ title: 'Home', tabBarAccessibilityLabel: 'Home tab' }}
      />
      <Tab.Screen
        name="MyJourneyTab"
        component={MyJourneyScreen}
        options={{ title: 'My Journey', tabBarAccessibilityLabel: 'My Journey tab' }}
      />
      <Tab.Screen
        name="PrepareTab"
        component={PrepareScreen}
        options={{ title: 'Prepare', tabBarAccessibilityLabel: 'Prepare tab' }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{ title: 'Settings', tabBarAccessibilityLabel: 'Settings tab' }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: { ...typography.h3, color: colors.textPrimary },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="PasswordReset"
          component={PasswordResetScreen}
          options={{ title: 'Reset Password' }}
        />
        <Stack.Screen
          name="MainTabs"
          component={MainTabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CareerBreakForm"
          component={CareerBreakFormScreen}
          options={({ route }) => ({
            title: route.params?.breakId ? 'Edit Career Break' : 'Add Career Break',
          })}
        />
        <Stack.Screen
          name="CareerBreakDetail"
          component={CareerBreakDetailScreen}
          options={{ title: 'Career Break Details' }}
        />
        <Stack.Screen
          name="ExplanationBuilder"
          component={ExplanationBuilderScreen}
          options={{ title: 'Explanation Builder' }}
        />
        <Stack.Screen
          name="InterviewPractice"
          component={InterviewPracticeScreen}
          options={{ title: 'Interview Practice' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
