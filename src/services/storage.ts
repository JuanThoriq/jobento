import AsyncStorage from '@react-native-async-storage/async-storage';

import { buildSeedState } from '@/data/seed';
import type { AppState } from '@/types';

/**
 * Persistence layer. AsyncStorage is React Native's simple on-device
 * key-value store (like localStorage on the web). All reads/writes go
 * through here, so swapping in a real backend API later only means
 * rewriting this file — screens never touch storage directly.
 */
const KEY = 'jobento:v1';

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.meals)) return parsed;
    }
  } catch {
    // Corrupt storage should never crash the app — fall through to seed.
  }
  const seed = buildSeedState();
  await saveState(seed);
  return seed;
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full/unavailable: keep running with in-memory state.
  }
}
