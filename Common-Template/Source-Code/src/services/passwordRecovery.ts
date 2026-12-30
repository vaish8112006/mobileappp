import { getSupabaseClient } from './supabase';

let pendingRecoveryUrl: string | null = null;

export function isPasswordRecoveryUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url);
    return (
      parsedUrl.protocol === 'resumenest:' &&
      (parsedUrl.hostname === 'reset-password' || parsedUrl.pathname === '/reset-password')
    );
  } catch {
    return false;
  }
}

export function rememberPasswordRecoveryUrl(url: string): void {
  if (isPasswordRecoveryUrl(url)) {
    pendingRecoveryUrl = url;
  }
}

export function takePasswordRecoveryUrl(): string | null {
  const url = pendingRecoveryUrl;
  pendingRecoveryUrl = null;
  return url;
}

export async function activatePasswordRecovery(url: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Password reset is unavailable until Supabase is configured.');
  }

  const parsedUrl = new URL(url);
  const code = parsedUrl.searchParams.get('code');
  if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw new Error(error.message);
    return;
  }

  const parameters = new URLSearchParams(parsedUrl.hash.slice(1));
  if (parameters.get('type') !== 'recovery') {
    throw new Error('This link is not a valid password reset link.');
  }

  const accessToken = parameters.get('access_token');
  const refreshToken = parameters.get('refresh_token');
  if (!accessToken || !refreshToken) {
    throw new Error('The password reset link is incomplete or expired. Request a new link.');
  }

  const { error } = await client.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw new Error(error.message);
}

export async function updateAccountPassword(password: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Password reset is unavailable until Supabase is configured.');
  }

  const { error } = await client.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}
