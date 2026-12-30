import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BrandMark, BrandWordmark } from '../components/BrandLogo';
import { Button, Card, InputField, ScreenContainer } from '../components/UI';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { validateEmail, validatePassword } from '../utils/validation';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;
type Mode = 'sign_in' | 'sign_up' | 'reset';

export function AuthScreen({ navigation }: Props) {
  const { signIn, signUp, requestPasswordReset, continueLocally, supabaseConfigured } = useApp();
  const [mode, setMode] = useState<Mode>('sign_in');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetMessages = () => {
    setError(null);
    setNotice(null);
  };

  const switchMode = (next: Mode) => {
    resetMessages();
    setMode(next);
  };

  const handleSubmit = async () => {
    resetMessages();

    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    if (mode !== 'reset') {
      const pwErr = validatePassword(password, mode === 'sign_up');
      if (pwErr) {
        setError(pwErr);
        return;
      }
    }

    if (mode === 'sign_up' && !fullName.trim()) {
      setError('Please enter your name so we can personalize your workspace.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'sign_in') {
        await signIn({ email, password });
        navigation.replace('MainTabs');
      } else if (mode === 'sign_up') {
        const res = await signUp({ email, password, fullName });
        if (res.needsEmailConfirmation) {
          setNotice('Check your email to confirm your account, then sign in.');
          setMode('sign_in');
          setPassword('');
        } else {
          navigation.replace('MainTabs');
        }
      } else {
        await requestPasswordReset(email);
        setNotice('Password reset instructions have been sent if an account matches that email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLocalStart = async () => {
    resetMessages();
    setLoading(true);
    try {
      await continueLocally(fullName);
      navigation.replace('MainTabs');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to start a private session. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.scrollContent}>
      <View style={styles.brandHeader}>
        <BrandMark size={58} />
        <BrandWordmark
          size="md"
          subtitle="Sign in with Supabase to protect and sync your personal preparation."
        />
      </View>

      {!supabaseConfigured ? (
        <Card tone="info">
          <View style={styles.infoRow}>
            <Ionicons name="information-circle-outline" size={20} color={colors.info} />
            <Text style={styles.infoTitle}>Supabase environment keys not set yet</Text>
          </View>
          <Text style={styles.infoBody}>
            Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to
            Source-Code/.env to enable cloud sign-up, sign-in, and password reset. No
            demo accounts or hardcoded credentials are included.
          </Text>
          <Button
            label="Continue Privately on This Device"
            variant="secondary"
            icon="phone-portrait-outline"
            onPress={() => void handleLocalStart()}
            loading={loading}
          />
        </Card>
      ) : null}

      <Card>
        <View style={styles.tabRow}>
          <Pressable
            onPress={() => switchMode('sign_in')}
            disabled={loading}
            style={[styles.modeTab, mode === 'sign_in' && styles.modeTabActive]}
          >
            <Text style={[styles.modeText, mode === 'sign_in' && styles.modeTextActive]}>
              Sign In
            </Text>
          </Pressable>
          <Pressable
            onPress={() => switchMode('sign_up')}
            disabled={loading}
            style={[styles.modeTab, mode === 'sign_up' && styles.modeTabActive]}
          >
            <Text style={[styles.modeText, mode === 'sign_up' && styles.modeTextActive]}>
              Create Account
            </Text>
          </Pressable>
        </View>

        {mode === 'reset' ? (
          <Text style={styles.helperCopy}>
            Enter your account email and we will send a password reset link via Supabase.
          </Text>
        ) : null}

        {mode === 'sign_up' ? (
          <InputField
            label="Full Name"
            placeholder="Your name"
            value={fullName}
            onChangeText={setFullName}
            editable={!loading}
            autoCapitalize="words"
            textContentType="name"
          />
        ) : null}

        <InputField
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          editable={!loading}
          autoCapitalize="none"
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        {mode !== 'reset' ? (
          <InputField
            label="Password"
            placeholder={mode === 'sign_up' ? 'At least 8 characters' : 'Your password'}
            value={password}
            onChangeText={setPassword}
            editable={!loading}
            secureTextEntry
            autoCapitalize="none"
            textContentType={mode === 'sign_up' ? 'newPassword' : 'password'}
          />
        ) : null}

        {error ? (
          <View style={styles.feedbackBoxDanger}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={styles.feedbackDanger}>{error}</Text>
          </View>
        ) : null}

        {notice ? (
          <View style={styles.feedbackBoxSuccess}>
            <Ionicons name="checkmark-circle-outline" size={18} color={colors.success} />
            <Text style={styles.feedbackSuccess}>{notice}</Text>
          </View>
        ) : null}

        <Button
          label={
            mode === 'sign_in'
              ? 'Sign In'
              : mode === 'sign_up'
                ? 'Create Account'
                : 'Send Reset Link'
          }
          onPress={() => void handleSubmit()}
          loading={loading}
          size="lg"
        />

        {mode === 'sign_in' ? (
          <Button
            label="Forgot password?"
            variant="ghost"
            size="sm"
            disabled={loading}
            onPress={() => switchMode('reset')}
          />
        ) : mode === 'reset' ? (
          <Button
            label="Back to Sign In"
            variant="ghost"
            size="sm"
            disabled={loading}
            onPress={() => switchMode('sign_in')}
          />
        ) : null}
      </Card>

      <Text style={styles.privacyNote}>
        Your information stays private and under your control. Resumenest starts empty
        with no pre-loaded career history.
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    justifyContent: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.md,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: colors.surface,
  },
  modeText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  modeTextActive: {
    color: colors.primary,
  },
  helperCopy: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoTitle: {
    ...typography.label,
    color: colors.info,
    flex: 1,
  },
  infoBody: {
    ...typography.bodySmall,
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
  feedbackBoxSuccess: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  feedbackSuccess: {
    flex: 1,
    ...typography.bodySmall,
    color: colors.success,
  },
  privacyNote: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
});
