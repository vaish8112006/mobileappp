import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured: boolean =
  supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    return null;
  }
  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return clientInstance;
}

export async function getAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
}): Promise<{ userId: string; email: string; needsEmailConfirmation: boolean }> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file.',
    );
  }
  const { data, error } = await client.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: { full_name: params.fullName.trim() },
    },
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Account creation did not return a user.');
  return {
    userId: data.user.id,
    email: data.user.email ?? params.email.trim(),
    needsEmailConfirmation: !data.session,
  };
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<{ userId: string; email: string; fullName: string }> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file.',
    );
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Sign-in did not return a user.');
  const metaName =
    typeof data.user.user_metadata?.full_name === 'string'
      ? data.user.user_metadata.full_name
      : '';
  return {
    userId: data.user.id,
    email: data.user.email ?? params.email.trim(),
    fullName: metaName,
  };
}

export async function sendPasswordReset(email: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env file.',
    );
  }
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: 'resumenest://reset-password',
  });
  if (error) throw new Error(error.message);
}

export async function signOutFromSupabase(scope: 'global' | 'local' = 'global'): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.auth.signOut({ scope });
  if (error) throw new Error(error.message);
}

export async function deleteSupabaseAccount(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.rpc('delete_own_account');
  if (error) throw new Error(error.message);
}
