import { supabase } from '@/services/supabase';
import type { AppState, Goals, Meal, MealType, Nutrients } from '@/types';

/**
 * Offline-first sync between AsyncStorage (device) and Supabase (cloud).
 *
 * How it works, in plain words:
 *  1. The app ALWAYS writes locally first — no internet needed, ever.
 *  2. When logged in, syncNow() pulls your cloud rows, merges them with the
 *     local copy using last-write-wins (newest `updatedAt` wins per meal),
 *     then pushes the merged result back up.
 *  3. Deletions travel as "tombstones" (deleted_at) so a meal deleted on
 *     one phone also disappears on the other.
 *  4. If sync fails (offline, server error), nothing is lost: local data
 *     stays, and the next sync simply retries. Meal rows are tiny
 *     (well under 1 KB each), so a full sync is cheap.
 *
 * Seed/demo meals (ids starting with "seed-") stay local-only and are
 * never uploaded, so your cloud starts clean with only real meals.
 */

// ---------------------------------------------------------------------------
// Database row shapes (mirror supabase/migrations/0001_init.sql)
// ---------------------------------------------------------------------------
interface ProfileRow {
  id: string;
  display_name: string | null;
  calorie_goal: number;
  protein_goal: number;
  water_goal_ml: number;
  updated_at: string;
}

interface MealRow {
  user_id: string;
  client_id: string;
  food_id: string | null;
  name: string;
  emoji: string;
  meal_type: MealType;
  eaten_at: string;
  portion: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  sugar_g: number; // added sugar
  saturated_fat_g: number;
  cholesterol_mg: number;
  sodium_mg: number;
  micronutrients: Partial<Nutrients>;
  cost_idr: number;
  rating: number | null;
  notes: string | null;
  updated_at: string;
  deleted_at: string | null;
}

interface WaterRow {
  user_id: string;
  date: string;
  ml: number;
  updated_at: string;
}

const MICRO_KEYS = [
  'vitaminA', 'vitaminC', 'vitaminD', 'vitaminE', 'vitaminK',
  'vitaminB6', 'vitaminB12', 'folate',
  'calcium', 'iron', 'magnesium', 'potassium', 'zinc',
] as const;

const isSeedMeal = (id: string) => id.startsWith('seed-');
const timeOf = (iso?: string | null) => (iso ? Date.parse(iso) || 0 : 0);

// ---------------------------------------------------------------------------
// Mapping: app Meal <-> database row
// ---------------------------------------------------------------------------
function mealToRow(meal: Meal, userId: string): MealRow {
  const n = meal.nutrients;
  const micronutrients: Partial<Nutrients> = {};
  for (const key of MICRO_KEYS) micronutrients[key] = n[key];
  return {
    user_id: userId,
    client_id: meal.id,
    food_id: meal.foodId ?? null,
    name: meal.name,
    emoji: meal.emoji,
    meal_type: meal.mealType,
    eaten_at: new Date(`${meal.date}T${meal.time}:00`).toISOString(),
    portion: meal.portion,
    calories: n.calories,
    protein_g: n.protein,
    carbs_g: n.carbs,
    fat_g: n.fat,
    fiber_g: n.fiber,
    sugar_g: n.addedSugar,
    saturated_fat_g: n.saturatedFat,
    cholesterol_mg: n.cholesterol,
    sodium_mg: n.sodium,
    micronutrients,
    cost_idr: meal.costIDR,
    rating: meal.rating ?? null,
    notes: meal.notes ?? null,
    updated_at: meal.updatedAt ?? new Date().toISOString(),
    deleted_at: null,
  };
}

function rowToMeal(row: MealRow): Meal {
  const eaten = new Date(row.eaten_at);
  const pad = (v: number) => String(v).padStart(2, '0');
  const micro = row.micronutrients ?? {};
  const nutrients: Nutrients = {
    calories: row.calories,
    protein: row.protein_g,
    carbs: row.carbs_g,
    fat: row.fat_g,
    fiber: row.fiber_g,
    addedSugar: row.sugar_g,
    saturatedFat: row.saturated_fat_g,
    cholesterol: row.cholesterol_mg,
    sodium: row.sodium_mg,
    vitaminA: micro.vitaminA ?? 0,
    vitaminC: micro.vitaminC ?? 0,
    vitaminD: micro.vitaminD ?? 0,
    vitaminE: micro.vitaminE ?? 0,
    vitaminK: micro.vitaminK ?? 0,
    vitaminB6: micro.vitaminB6 ?? 0,
    vitaminB12: micro.vitaminB12 ?? 0,
    folate: micro.folate ?? 0,
    calcium: micro.calcium ?? 0,
    iron: micro.iron ?? 0,
    magnesium: micro.magnesium ?? 0,
    potassium: micro.potassium ?? 0,
    zinc: micro.zinc ?? 0,
  };
  return {
    id: row.client_id,
    foodId: row.food_id ?? undefined,
    name: row.name,
    emoji: row.emoji,
    mealType: row.meal_type,
    date: `${eaten.getFullYear()}-${pad(eaten.getMonth() + 1)}-${pad(eaten.getDate())}`,
    time: `${pad(eaten.getHours())}:${pad(eaten.getMinutes())}`,
    portion: Number(row.portion) || 1,
    nutrients,
    costIDR: row.cost_idr,
    rating: row.rating ?? undefined,
    notes: row.notes ?? undefined,
    updatedAt: row.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------
export interface SyncResult {
  state: AppState;
  syncedAt: string;
  pushed: number;
  pulled: number;
}

/**
 * Pull -> merge (last-write-wins) -> push. Throws on network/server error;
 * the caller keeps local state untouched in that case and retries later.
 */
export async function syncNow(local: AppState, userId: string): Promise<SyncResult> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');

  // 1) Pull everything of yours (RLS guarantees these are only your rows).
  const [profileRes, mealsRes, waterRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('meals').select('*').eq('user_id', userId),
    supabase.from('daily_water').select('*').eq('user_id', userId),
  ]);
  if (profileRes.error) throw profileRes.error;
  if (mealsRes.error) throw mealsRes.error;
  if (waterRes.error) throw waterRes.error;

  const remoteProfile = profileRes.data as ProfileRow | null;
  const remoteMeals = (mealsRes.data ?? []) as MealRow[];
  const remoteWater = (waterRes.data ?? []) as WaterRow[];

  // 2) Merge meals by client_id. Seed meals are local-only, keep them aside.
  const seedMeals = local.meals.filter((m) => isSeedMeal(m.id));
  const merged = new Map<string, Meal>();
  for (const meal of local.meals) {
    if (!isSeedMeal(meal.id)) merged.set(meal.id, meal);
  }
  const tombstones = new Map((local.deletedMeals ?? []).map((t) => [t.id, t.deletedAt]));
  let pulled = 0;

  for (const row of remoteMeals) {
    const localMeal = merged.get(row.client_id);
    const localDeletedAt = tombstones.get(row.client_id);
    if (row.deleted_at) {
      // Deleted in the cloud: remove locally unless edited here afterwards.
      if (localMeal && timeOf(localMeal.updatedAt) > timeOf(row.deleted_at)) {
        tombstones.delete(row.client_id); // local edit wins, will resurrect on push
      } else {
        if (localMeal) pulled += 1;
        merged.delete(row.client_id);
        tombstones.set(row.client_id, row.deleted_at);
      }
      continue;
    }
    if (localDeletedAt && timeOf(localDeletedAt) >= timeOf(row.updated_at)) {
      continue; // deleted here after last cloud edit; push will mark it deleted
    }
    if (!localMeal || timeOf(row.updated_at) > timeOf(localMeal.updatedAt)) {
      merged.set(row.client_id, rowToMeal(row));
      tombstones.delete(row.client_id);
      pulled += 1;
    }
  }

  // 3) Merge goals: profile row vs local goals, newest wins.
  let goals: Goals = local.goals;
  let goalsUpdatedAt = local.goalsUpdatedAt;
  if (remoteProfile && timeOf(remoteProfile.updated_at) > timeOf(local.goalsUpdatedAt)) {
    goals = {
      calories: remoteProfile.calorie_goal,
      protein: remoteProfile.protein_goal,
      waterMl: remoteProfile.water_goal_ml,
    };
    goalsUpdatedAt = remoteProfile.updated_at;
  }

  // 4) Merge water per day, newest edit wins. Only days the user actually
  //    edited locally (waterUpdatedAtByDate) are pushed, so seed water
  //    never pollutes the cloud.
  const waterByDate = { ...local.waterByDate };
  const waterUpdatedAtByDate = { ...(local.waterUpdatedAtByDate ?? {}) };
  for (const row of remoteWater) {
    if (timeOf(row.updated_at) > timeOf(waterUpdatedAtByDate[row.date])) {
      waterByDate[row.date] = row.ml;
      waterUpdatedAtByDate[row.date] = row.updated_at;
    }
  }

  // 5) Push the merged result back up (upserts are idempotent, safe to retry).
  const mealRows = [...merged.values()].map((m) => mealToRow(m, userId));
  const tombstoneRows: MealRow[] = [...tombstones.entries()]
    .filter(([id]) => !merged.has(id))
    .map(([id, deletedAt]) => {
      const remote = remoteMeals.find((r) => r.client_id === id);
      const base = remote ?? mealToRow(
        {
          id, name: '(dihapus)', emoji: '🍱', mealType: 'snack',
          date: deletedAt.slice(0, 10), time: '00:00', portion: 1,
          nutrients: {
            calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, addedSugar: 0,
            saturatedFat: 0, cholesterol: 0, sodium: 0, vitaminA: 0, vitaminC: 0,
            vitaminD: 0, vitaminE: 0, vitaminK: 0, vitaminB6: 0, vitaminB12: 0,
            folate: 0, calcium: 0, iron: 0, magnesium: 0, potassium: 0, zinc: 0,
          },
          costIDR: 0,
        },
        userId,
      );
      return { ...base, user_id: userId, deleted_at: deletedAt, updated_at: deletedAt };
    });

  const waterRows: WaterRow[] = Object.entries(waterUpdatedAtByDate).map(([date, updatedAt]) => ({
    user_id: userId,
    date,
    ml: waterByDate[date] ?? 0,
    updated_at: updatedAt,
  }));

  const pushes: PromiseLike<{ error: unknown }>[] = [
    supabase.from('profiles').upsert({
      id: userId,
      calorie_goal: goals.calories,
      protein_goal: goals.protein,
      water_goal_ml: goals.waterMl,
      updated_at: goalsUpdatedAt ?? new Date().toISOString(),
    }),
  ];
  if (mealRows.length || tombstoneRows.length) {
    pushes.push(
      supabase.from('meals').upsert([...mealRows, ...tombstoneRows], {
        onConflict: 'user_id,client_id',
      }),
    );
  }
  if (waterRows.length) {
    pushes.push(
      supabase.from('daily_water').upsert(waterRows, { onConflict: 'user_id,date' }),
    );
  }
  for (const push of pushes) {
    const { error } = await push;
    if (error) throw error;
  }

  const syncedAt = new Date().toISOString();
  return {
    state: {
      ...local,
      meals: [...seedMeals, ...merged.values()],
      goals,
      goalsUpdatedAt,
      waterByDate,
      waterUpdatedAtByDate,
      deletedMeals: [...tombstones.entries()].map(([id, deletedAt]) => ({ id, deletedAt })),
      lastSyncedAt: syncedAt,
    },
    syncedAt,
    pushed: mealRows.length + tombstoneRows.length + waterRows.length,
    pulled,
  };
}
