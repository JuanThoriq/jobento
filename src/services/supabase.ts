import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

/**
 * Supabase client (cloud mode).
 *
 * JoBento works in two modes:
 *  1. Local mode (default): no env vars -> `supabase` is null, the app is
 *     fully offline with AsyncStorage + seed data. Nothing breaks.
 *  2. Cloud mode: EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_ANON_KEY
 *     are set in `.env` (copy `.env.example`), so Auth + Postgres sync turn on.
 *
 * The anon/publishable key is safe to ship in the app BECAUSE Row Level
 * Security (RLS) in supabase/migrations/0001_init.sql restricts every user
 * to their own rows. NEVER put the service_role key in the app or in .env —
 * it bypasses RLS completely.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

// During Expo Router static rendering (web export) this module also runs in
// Node, where AsyncStorage's web backend needs `window`. Skip creating the
// client there; the browser creates it on hydration. Native is unaffected.
const isServerRender = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase: SupabaseClient | null =
  isSupabaseConfigured && !isServerRender
  ? createClient(url as string, anonKey as string, {
      auth: {
        // Keep the login session on the device (like the app data itself).
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        // No web redirect flow in a native app; email/password only.
        detectSessionInUrl: false,
      },
    })
  : null;

export interface CloudUser {
  id: string;
  email: string;
}

/** Current logged-in user, or null in local mode / when logged out. */
export async function getCurrentUser(): Promise<CloudUser | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  return user ? { id: user.id, email: user.email ?? '' } : null;
}

/** Subscribe to login/logout. Returns an unsubscribe function. */
export function onAuthChange(callback: (user: CloudUser | null) => void): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user;
    callback(user ? { id: user.id, email: user.email ?? '' } : null);
  });
  return () => data.subscription.unsubscribe();
}

export async function signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  // If email confirmation is ON in the Supabase dashboard, there is no
  // session yet — the user must click the link in their inbox first.
  return { needsConfirmation: !data.session };
}

export async function signIn(email: string, password: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}
