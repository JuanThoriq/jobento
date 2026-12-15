import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { buildSeedState, emptyState } from '@/data/seed';
import { loadState, saveState } from '@/services/storage';
import {
  getCurrentUser,
  isSupabaseConfigured,
  onAuthChange,
  signIn as authSignIn,
  signOut as authSignOut,
  signUp as authSignUp,
  type CloudUser,
} from '@/services/supabase';
import { syncNow as runSync } from '@/services/sync';
import type { AppState, Goals, Meal } from '@/types';

/**
 * Global app state via React Context.
 *
 * Learning note: Context lets any screen read/update shared state without
 * passing props down through every component ("prop drilling"). For a
 * bigger app you might reach for Zustand/Redux, but Context + useState is
 * plenty here and has zero extra dependencies.
 *
 * Cloud sync is layered on top without changing how screens work:
 * every action writes locally first (offline-first), stamps `updatedAt`,
 * and — only when Supabase is configured AND the user is logged in —
 * schedules a background sync. In local mode none of that runs.
 */
export type SyncStatus = 'lokal' | 'terhubung' | 'menyinkronkan' | 'gagal';

interface Store {
  ready: boolean;
  state: AppState;
  addMeal: (meal: Meal) => void;
  updateMeal: (meal: Meal) => void;
  deleteMeal: (id: string) => void;
  setGoals: (goals: Goals) => void;
  addWater: (dateISO: string, deltaMl: number) => void;
  resetDemoData: () => void;
  clearAllData: () => void;
  // Cloud (Supabase) — all inert in local mode
  cloudConfigured: boolean;
  cloudUser: CloudUser | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);
const nowISO = () => new Date().toISOString();

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<AppState>(() => emptyState());
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('lokal');
  const [syncError, setSyncError] = useState<string | null>(null);
  const firstSave = useRef(true);
  const stateRef = useRef(state);
  stateRef.current = state;
  const syncingRef = useRef(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load persisted state once, on app start.
  useEffect(() => {
    let cancelled = false;
    loadState().then((loaded) => {
      if (!cancelled) {
        setState(loaded);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist every change (skip the initial empty state before load).
  useEffect(() => {
    if (!ready) return;
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    saveState(state);
  }, [state, ready]);

  const syncNow = useCallback(async () => {
    if (!isSupabaseConfigured || !cloudUser || syncingRef.current) return;
    syncingRef.current = true;
    setSyncStatus('menyinkronkan');
    try {
      const result = await runSync(stateRef.current, cloudUser.id);
      setState(result.state);
      setSyncStatus('terhubung');
      setSyncError(null);
    } catch (error) {
      // Offline or server error: local data is safe, next sync retries.
      setSyncStatus('gagal');
      setSyncError(error instanceof Error ? error.message : 'Sinkronisasi gagal.');
    } finally {
      syncingRef.current = false;
    }
  }, [cloudUser]);

  // Debounced background sync after local writes (cloud mode only).
  const scheduleSync = useCallback(() => {
    if (!isSupabaseConfigured || !cloudUser) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      void syncNow();
    }, 1500);
  }, [cloudUser, syncNow]);

  // Track login state; pull/sync on app start and right after login.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    getCurrentUser().then((user) => {
      if (!cancelled) setCloudUser(user);
    });
    const unsubscribe = onAuthChange((user) => {
      setCloudUser(user);
      setSyncStatus(user ? 'terhubung' : 'lokal');
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (ready && cloudUser) void syncNow();
    // Only on login/app-start, not on every state change (scheduleSync
    // handles writes). syncNow identity changes with cloudUser only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, cloudUser]);

  const addMeal = useCallback(
    (meal: Meal) => {
      setState((s) => ({ ...s, meals: [...s.meals, { ...meal, updatedAt: nowISO() }] }));
      scheduleSync();
    },
    [scheduleSync],
  );

  const updateMeal = useCallback(
    (meal: Meal) => {
      setState((s) => ({
        ...s,
        meals: s.meals.map((m) => (m.id === meal.id ? { ...meal, updatedAt: nowISO() } : m)),
      }));
      scheduleSync();
    },
    [scheduleSync],
  );

  const deleteMeal = useCallback(
    (id: string) => {
      setState((s) => ({
        ...s,
        meals: s.meals.filter((m) => m.id !== id),
        // Remember the deletion so it can sync (tombstone). Seed meals are
        // local-only, so they need no tombstone.
        deletedMeals: id.startsWith('seed-')
          ? s.deletedMeals
          : [...(s.deletedMeals ?? []).filter((t) => t.id !== id), { id, deletedAt: nowISO() }],
      }));
      scheduleSync();
    },
    [scheduleSync],
  );

  const setGoals = useCallback(
    (goals: Goals) => {
      setState((s) => ({ ...s, goals, goalsUpdatedAt: nowISO() }));
      scheduleSync();
    },
    [scheduleSync],
  );

  const addWater = useCallback(
    (dateISO: string, deltaMl: number) => {
      setState((s) => ({
        ...s,
        waterByDate: {
          ...s.waterByDate,
          [dateISO]: Math.max(0, (s.waterByDate[dateISO] ?? 0) + deltaMl),
        },
        waterUpdatedAtByDate: { ...(s.waterUpdatedAtByDate ?? {}), [dateISO]: nowISO() },
      }));
      scheduleSync();
    },
    [scheduleSync],
  );

  // Reset/clear also tombstone real (non-seed) meals so the cloud copy
  // follows suit on next sync instead of resurrecting them.
  const tombstoneRealMeals = (s: AppState) => [
    ...(s.deletedMeals ?? []),
    ...s.meals
      .filter((m) => !m.id.startsWith('seed-'))
      .map((m) => ({ id: m.id, deletedAt: nowISO() })),
  ];

  const resetDemoData = useCallback(() => {
    setState((s) => ({ ...buildSeedState(), deletedMeals: tombstoneRealMeals(s) }));
    scheduleSync();
  }, [scheduleSync]);

  const clearAllData = useCallback(() => {
    setState((s) => ({
      ...emptyState(),
      deletedMeals: tombstoneRealMeals(s),
      waterUpdatedAtByDate: Object.fromEntries(
        Object.keys(s.waterByDate).map((date) => [date, nowISO()]),
      ),
      goalsUpdatedAt: nowISO(),
    }));
    scheduleSync();
  }, [scheduleSync]);

  const signIn = useCallback(async (email: string, password: string) => {
    await authSignIn(email, password);
    // onAuthChange fires -> cloudUser set -> sync effect runs.
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    return authSignUp(email, password);
  }, []);

  const signOut = useCallback(async () => {
    await authSignOut();
    setCloudUser(null);
    setSyncStatus('lokal');
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      state,
      addMeal,
      updateMeal,
      deleteMeal,
      setGoals,
      addWater,
      resetDemoData,
      clearAllData,
      cloudConfigured: isSupabaseConfigured,
      cloudUser,
      syncStatus: cloudUser ? syncStatus : 'lokal',
      syncError,
      signIn,
      signUp,
      signOut,
      syncNow,
    }),
    [
      ready, state, addMeal, updateMeal, deleteMeal, setGoals, addWater,
      resetDemoData, clearAllData, cloudUser, syncStatus, syncError,
      signIn, signUp, signOut, syncNow,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}

/** UUID v4 without a dependency — also valid as a database-friendly id. */
export function newMealId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
