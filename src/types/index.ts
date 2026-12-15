/**
 * Core domain types for JoBento.
 *
 * Learning note: keeping every shared type in one place means screens,
 * components and services all agree on the shape of the data. If you add a
 * nutrient later, TypeScript will point at every place that needs updating.
 */

/** Every nutrient JoBento tracks, macros and micros together. */
export interface Nutrients {
  // Macros / energy
  calories: number; // kcal
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  fiber: number; // g
  // "Stay under" limits
  addedSugar: number; // g
  saturatedFat: number; // g
  cholesterol: number; // mg
  sodium: number; // mg
  // Vitamins
  vitaminA: number; // mcg RAE
  vitaminC: number; // mg
  vitaminD: number; // mcg
  vitaminE: number; // mg
  vitaminK: number; // mcg
  vitaminB6: number; // mg
  vitaminB12: number; // mcg
  folate: number; // mcg DFE
  // Minerals
  calcium: number; // mg
  iron: number; // mg
  magnesium: number; // mg
  potassium: number; // mg
  zinc: number; // mg
}

export type NutrientKey = keyof Nutrients;

/**
 * "reach"  = aim to get at least this much (protein, fiber, vitamins…)
 * "limit"  = aim to stay under this much (sodium, added sugar…)
 * The UI colours and wording depend on this distinction.
 */
export type NutrientKind = 'reach' | 'limit';
export type NutrientGroup = 'Macros' | 'Vitamins' | 'Minerals' | 'Limits';

export interface NutrientMeta {
  key: NutrientKey;
  label: string;
  unit: string;
  /** Daily reference target (FDA Daily Value, see src/data/nutrients.ts). */
  target: number;
  kind: NutrientKind;
  group: NutrientGroup;
  /** Short plain-language tip shown when coverage is low / limit exceeded. */
  tip: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Meal {
  id: string;
  /** Set when the meal came from the preset food database. */
  foodId?: string;
  name: string;
  emoji: string;
  mealType: MealType;
  /** Local calendar date, YYYY-MM-DD. Strings sort correctly and avoid TZ bugs. */
  date: string;
  /** 24h time, HH:mm. */
  time: string;
  /** Portion multiplier applied to the preset serving (1 = one serving). */
  portion: number;
  /** Nutrients for the portion actually eaten (already scaled). */
  nutrients: Nutrients;
  costIDR: number;
  rating?: number; // 1–5
  notes?: string;
  /** ISO timestamp of last edit — used for last-write-wins cloud sync. */
  updatedAt?: string;
}

/** A preset food with an estimated nutrient profile per serving. */
export type FoodTag =
  | 'tinggi-protein'
  | 'rendah-kalori'
  | 'vegetarian'
  | 'sarapan'
  | 'camilan'
  | 'tinggi-serat';

export interface FoodPreset {
  id: string;
  /** Category tags powering the Jelajahi (Explore) filters. */
  tags: FoodTag[];
  name: string;
  emoji: string;
  description: string;
  serving: string;
  defaultCostIDR: number;
  nutrients: Nutrients;
}

/** User-editable daily goals. Other nutrients use reference targets. */
export interface Goals {
  calories: number;
  protein: number;
  waterMl: number;
}

/** A deleted meal remembered locally so the deletion can sync later. */
export interface MealTombstone {
  id: string;
  deletedAt: string; // ISO timestamp
}

/** Everything persisted on the device. */
export interface AppState {
  version: 1;
  meals: Meal[];
  goals: Goals;
  /** date (YYYY-MM-DD) -> water drunk that day, in ml */
  waterByDate: Record<string, number>;
  // --- Sync bookkeeping (optional so old saved data still loads) ---
  /** Meals deleted locally, waiting to be marked deleted in the cloud. */
  deletedMeals?: MealTombstone[];
  goalsUpdatedAt?: string;
  /** date -> ISO timestamp of last water edit that day */
  waterUpdatedAtByDate?: Record<string, string>;
  lastSyncedAt?: string;
}
