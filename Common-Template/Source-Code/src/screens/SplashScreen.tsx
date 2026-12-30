import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { BrandMark, BrandWordmark } from '../components/BrandLogo';
import { useApp } from '../state/AppContext';
import { colors, spacing, typography } from '../theme/tokens';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  const { hydrated, onboardingCompleted, isAuthenticated } = useApp();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 650,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  useEffect(() => {
    if (!hydrated) return;

    const timer = setTimeout(() => {
      if (!onboardingCompleted) {
        navigation.replace('Onboarding');
      } else if (!isAuthenticated) {
        navigation.replace('Auth');
      } else {
        navigation.replace('MainTabs');
      }
    }, 850);

    return () => clearTimeout(timer);
  }, [hydrated, onboardingCompleted, isAuthenticated, navigation]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Animated.View
        style={[
          styles.content,
          { opacity, transform: [{ translateY }] },
        ]}
      >
        <BrandMark size={84} variant="tile" />
        <BrandWordmark
          size="lg"
          subtitle="Clarity and confidence for every chapter of your career."
        />
      </Animated.View>
      <Text style={styles.footer}>Private by design • Built only from your words</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  content: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  footer: {
    position: 'absolute',
    bottom: 44,
    ...typography.caption,
    color: colors.textMuted,
  },
});
