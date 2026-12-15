import { FOOD_PRESETS } from './foods';
import { DEFAULT_GOALS } from './nutrients';
import type { AppState, Meal, MealType } from '@/types';
import { addDaysISO, todayISO } from '@/utils/date';
import { scaleNutrients } from '@/utils/nutrition';

/**
 * Demo data, generated relative to today so the app always looks alive.
 * Deterministic: the same pattern every reset (a tiny seeded RNG), which
 * makes screenshots and debugging predictable. Delete/reset from Settings.
 */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const BREAKFAST = ['bubur-ayam', 'oatmeal-pisang', 'telur-dadar', 'yogurt-buah', 'nasi-goreng'];
const LUNCH = ['nasi-padang', 'ayam-geprek', 'soto-ayam', 'gado-gado', 'ayam-bakar', 'ikan-bakar', 'sayur-asem'];
const DINNER = ['sate-ayam', 'bakso', 'mie-goreng', 'rendang-nasi', 'soto-ayam', 'gado-gado', 'ayam-bakar'];
const SNACK = ['kopi-susu', 'pisang', 'alpukat', 'tempe-goreng', 'yogurt-buah'];

function pick(rand: () => number, ids: string[]) {
  const id = ids[Math.floor(rand() * ids.length)];
  return FOOD_PRESETS.find((f) => f.id === id) ?? FOOD_PRESETS[0];
}

let counter = 0;
function makeMeal(
  rand: () => number,
  date: string,
  mealType: MealType,
  time: string,
  ids: string[],
): Meal {
  const food = pick(rand, ids);
  const portion = [0.5, 1, 1, 1, 1.5][Math.floor(rand() * 5)];
  counter += 1;
  return {
    id: `seed-${date}-${mealType}-${counter}`,
    foodId: food.id,
    name: food.name,
    emoji: food.emoji,
    mealType,
    date,
    time,
    portion,
    nutrients: scaleNutrients(food.nutrients, portion),
    costIDR: Math.round(food.defaultCostIDR * portion),
    rating: 3 + Math.floor(rand() * 3),
  };
}

export function buildSeedState(): AppState {
  const rand = rng(20261215);
  const today = todayISO();
  const meals: Meal[] = [];
  const waterByDate: Record<string, number> = {};

  for (let offset = 44; offset >= 0; offset--) {
    const date = addDaysISO(today, -offset);
    if (offset % 11 === 5) continue; // occasional untracked day
    meals.push(makeMeal(rand, date, 'breakfast', '07:30', BREAKFAST));
    meals.push(makeMeal(rand, date, 'lunch', '12:30', LUNCH));
    if (offset !== 0) meals.push(makeMeal(rand, date, 'dinner', '19:00', DINNER));
    if (rand() > 0.45) meals.push(makeMeal(rand, date, 'snack', '15:30', SNACK));
    waterByDate[date] = 1000 + Math.floor(rand() * 6) * 250;
  }

  return { version: 1, meals, goals: { ...DEFAULT_GOALS }, waterByDate };
}

export function emptyState(): AppState {
  return { version: 1, meals: [], goals: { ...DEFAULT_GOALS }, waterByDate: {} };
}
