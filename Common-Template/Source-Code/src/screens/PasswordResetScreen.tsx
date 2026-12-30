import React, { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { BrandMark, BrandWordmark } from '../components/BrandLogo';
import { Button, Card, InputField, ScreenContainer } from '../components/UI';
import {
  activatePasswordRecovery,
  takePasswordRecoveryUrl,
  updateAccountPassword,
} from '../services/passwordRecovery';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { RootStackParamList } from '../navigation/types';
import { validatePassword } from '../utils/validation';

type Props = NativeStackScreenProps<RootStackParamList, 'PasswordReset'>;

export function PasswordResetScreen({ navigation }: Props) {
  const { signOut } = useApp();
  const [sessionReady, setSessionReady] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const recoveryUrl = takePasswordRecoveryUrl();
    if (!recoveryUrl) {
      setError('Open the password reset link from your email to continue.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    void activatePasswordRecovery(recoveryUrl)
      .then(() => {
        if (active) setSessionReady(true);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to verify this password reset link. Request a new link.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleUpdatePassword = async () => {
    setError(null);
    const passwordError = validatePassword(password, true);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await updateAccountPassword(password);
      setPasswordUpdated(true);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update your password.');
    } finally {
      setLoading(false);
    }
  };

  const handleReturnToSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signOut();
      navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
    } catch (err) {
      setError(
        err instanceof Error
          ? `Your password was updated, but sign-out failed: ${err.message}`
          : 'Your password was updated, but sign-out failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBackToSignIn = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.content}>
      <View style={styles.brandHeader}>
        <BrandMark size={58} />
        <BrandWordmark size="md" subtitle="Secure your next step with a new password." />
      </View>

      <Card>
        <Text style={styles.title}>
          {passwordUpdated ? 'Password updated' : 'Choose a new password'}
        </Text>
        <Text style={styles.description}>
          {passwordUpdated
            ? 'Your password has been changed. Sign in with your new password to continue.'
            : sessionReady
              ? 'Create a new password for your Resumenest account.'
              : 'Verifying your password reset link...'}
        </Text>

        {sessionReady && !passwordUpdated ? (
          <>
            <InputField
              label="New Password"
              placeholder="At least 8 characters"
              value={password}
              onChangeText={setPassword}
              editable={!loading}
              secureTextEntry
              autoCapitalize="none"
              textContentType="newPassword"
            />
            <InputField
              label="Confirm New Password"
              placeholder="Enter your new password again"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!loading}
              secureTextEntry
              autoCapitalize="none"
              textContentType="newPassword"
            />
          </>
        ) : null}

        {error ? (
          <View style={styles.feedbackBoxDanger}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={styles.feedbackDanger}>{error}</Text>
          </View>
        ) : null}

        {passwordUpdated ? (
          <Button
            label="Continue to Sign In"
            onPress={() => void handleReturnToSignIn()}
            loading={loading}
            size="lg"
          />
        ) : sessionReady ? (
          <Button
            label="Update Password"
            onPress={() => void handleUpdatePassword()}
            loading={loading}
            size="lg"
          />
        ) : error ? (
          <Button label="Back to Sign In" onPress={handleBackToSignIn} variant="secondary" />
        ) : null}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
  },
  feedbackBoxDanger: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  feedbackDanger: {
    flex: 1,
    ...typography.bodySmall,
    color: colors.danger,
  },
});
