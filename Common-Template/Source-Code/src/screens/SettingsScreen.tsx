import React, { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Badge,
  Button,
  Card,
  Chip,
  InputField,
  ScreenContainer,
} from '../components/UI';
import { EXPLANATION_TONES } from '../features/explanation/explanationBuilder';
import { exportUserData } from '../services/exportService';
import { isApiConfigured } from '../services/api';
import { useApp } from '../state/AppContext';
import { ExplanationTone } from '../types';
import { colors, spacing, typography } from '../theme/tokens';
import { MainTabParamList, RootStackParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'SettingsTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function SettingsScreen({ navigation }: Props) {
  const {
    profile,
    supabaseConfigured,
    careerBreaks,
    savedExplanations,
    practiceDrafts,
    updateProfile,
    buildExportBundle,
    signOut,
    deleteAccountAndData,
  } = useApp();

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [targetRole, setTargetRole] = useState(profile?.targetRole ?? '');
  const [preferredTone, setPreferredTone] = useState<ExplanationTone>(
    profile?.preferredTone ?? 'professional',
  );
  const [savedProfileMsg, setSavedProfileMsg] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFullName(profile?.fullName ?? '');
    setTargetRole(profile?.targetRole ?? '');
    setPreferredTone(profile?.preferredTone ?? 'professional');
  }, [profile]);

  const handleSaveProfile = async () => {
    setProfileError(null);
    setBusy(true);
    try {
      await updateProfile({ fullName, targetRole, preferredTone });
      setSavedProfileMsg(true);
      setTimeout(() => setSavedProfileMsg(false), 2500);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile changes.');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async (format: 'markdown' | 'json') => {
    setExportStatus(null);
    setExportError(null);
    setExporting(true);
    try {
      await exportUserData(buildExportBundle(), format);
      setExportStatus(`Export prepared as ${format === 'json' ? 'JSON' : 'readable Markdown'}.`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export data.');
    } finally {
      setExporting(false);
    }
  };

  const handleSignOut = async () => {
    setSignOutError(null);
    setSigningOut(true);
    try {
      await signOut();
      const rootNav = navigation.getParent();
      if (rootNav) {
        rootNav.reset({ index: 0, routes: [{ name: 'Auth' }] });
      } else {
        setSignOutError('You are signed out. Reopen the app to return to sign in.');
      }
    } catch (err) {
      setSignOutError(
        err instanceof Error ? err.message : 'Unable to sign out. Please try again.',
      );
    } finally {
      setSigningOut(false);
    }
  };

  const confirmDeleteAccount = () => {
    const message =
      'This will permanently delete your account, profile, career-break entries, saved explanations, and interview practice drafts. This cannot be undone.';
    const run = async () => {
      setDeletingAccount(true);
      try {
        await deleteAccountAndData();
        const rootNav = navigation.getParent();
        if (rootNav) {
          rootNav.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to delete account.';
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Delete failed', msg);
        }
      } finally {
        setDeletingAccount(false);
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        void run();
      }
      return;
    }
    Alert.alert('Delete account & all data?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete Permanently', style: 'destructive', onPress: () => void run() },
    ]);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>
          Manage your profile, privacy, exports, and account.
        </Text>
      </View>

      <Card>
        <Text style={styles.sectionTitle}>Profile</Text>
        {profile?.email ? (
          <Text style={styles.emailText}>Signed in as {profile.email}</Text>
        ) : (
          <Badge label="Private on-device session" tone="primary" />
        )}

        <InputField
          label="Full Name"
          optional
          placeholder="Your name"
          value={fullName}
          onChangeText={setFullName}
        />

        <InputField
          label="Target Role"
          optional
          placeholder="e.g., Operations Manager, Frontend Engineer"
          value={targetRole}
          onChangeText={setTargetRole}
          helper="Optional — used to tailor readiness and transition sentences."
        />

        <Text style={styles.subLabel}>Default Explanation Tone</Text>
        <View style={styles.chipWrap}>
          {EXPLANATION_TONES.map((t) => (
            <Chip
              key={t.id}
              label={t.label}
              selected={preferredTone === t.id}
              onPress={() => setPreferredTone(t.id)}
            />
          ))}
        </View>

        <Button
          label={savedProfileMsg ? 'Profile Saved' : 'Save Profile'}
          icon={savedProfileMsg ? 'checkmark' : 'save-outline'}
          onPress={() => void handleSaveProfile()}
          loading={busy}
        />
        {profileError ? <Text style={styles.signOutError}>{profileError}</Text> : null}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Export Your Data</Text>
        <Text style={styles.body}>
          Download or share your own timeline ({careerBreaks.length}), saved
          explanations ({savedExplanations.length}), and practice drafts (
          {practiceDrafts.length}) anytime.
        </Text>
        <View style={styles.btnRow}>
          <Button
            label="Readable (.md)"
            variant="secondary"
            size="sm"
            icon="document-outline"
            onPress={() => void handleExport('markdown')}
            loading={exporting}
            disabled={exporting}
            style={{ flex: 1 }}
          />
          <Button
            label="Structured (.json)"
            variant="outline"
            size="sm"
            icon="code-slash-outline"
            onPress={() => void handleExport('json')}
            loading={exporting}
            disabled={exporting}
            style={{ flex: 1 }}
          />
        </View>
        {exportStatus ? <Text style={styles.statusText}>{exportStatus}</Text> : null}
        {exportError ? <Text style={styles.errorText}>{exportError}</Text> : null}
      </Card>

      <Card tone="info">
        <View style={styles.infoHead}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.info} />
          <Text style={styles.infoTitle}>Privacy & What Is Stored</Text>
        </View>
        <Text style={styles.body}>
          Your profile, career-break dates, optional descriptions, activities, notes,
          saved explanations, and practice drafts are stored. Local-only sessions keep
          this information on this device. Signed-in accounts use your Supabase
          PostgreSQL project when both Supabase and the API are configured; database
          access is scoped to your account. Optional notes may contain personal
          information. Exports include your profile, timeline, notes, explanations,
          and practice drafts. Passwords are handled by Supabase Auth and aren't part
          of your export. No demo histories or fabricated career details are added.
        </Text>
        <Text style={styles.body}>
          Delete Account & All Data removes your account records from the connected
          database and clears Resumenest data stored on this device. Deletion is
          permanent.
        </Text>
        <View style={styles.statusRow}>
          <Badge
            label={supabaseConfigured ? 'Supabase: Configured' : 'Supabase: Env Needed'}
            tone={supabaseConfigured ? 'success' : 'warning'}
          />
          <Badge
            label={isApiConfigured ? 'API: Configured' : 'API: Local Only'}
            tone={isApiConfigured ? 'success' : 'neutral'}
          />
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Account</Text>
        {signOutError ? <Text style={styles.signOutError}>{signOutError}</Text> : null}
        <Button
          label="Sign Out"
          variant="outline"
          icon="log-out-outline"
          onPress={() => void handleSignOut()}
          loading={signingOut}
          disabled={deletingAccount}
        />
        <Button
          label="Delete Account & All Data"
          variant="danger"
          icon="trash-outline"
          onPress={confirmDeleteAccount}
          loading={deletingAccount}
          disabled={signingOut}
        />
      </Card>

      <Text style={styles.version}>Resumenest v1.0.0</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.bodySmall, color: colors.textSecondary },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  subLabel: { ...typography.label, color: colors.textSecondary },
  emailText: { ...typography.bodySmall, color: colors.primary },
  body: { ...typography.bodySmall, color: colors.textSecondary, lineHeight: 20 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  statusText: { ...typography.caption, color: colors.success },
  errorText: { ...typography.caption, color: colors.danger },
  signOutError: { ...typography.bodySmall, color: colors.danger },
  infoHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  infoTitle: { ...typography.label, color: colors.info },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
});
