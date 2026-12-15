import { META_BY_KEY, NUTRIENT_META, targetFor, ZERO_NUTRIENTS } from '@/data/nutrients';
import type { Goals, Meal, NutrientKey, Nutrients } from '@/types';
import { addDaysISO } from './date';

/** Pure functions only — easy to test, no React, no storage. */

export function scaleNutrients(n: Nutrients, factor: number): Nutrients {
  const out = { ...ZERO_NUTRIENTS };
  (Object.keys(out) as NutrientKey[]).forEach((k) => {
    out[k] = Math.round(n[k] * factor * 10) / 10;
  });
  return out;
}

export function sumNutrients(meals: Meal[]): Nutrients {
  const out = { ...ZERO_NUTRIENTS };
  for (const meal of meals) {
    (Object.keys(out) as NutrientKey[]).forEach((k) => {
      out[k] += meal.nutrients[k] ?? 0;
    });
  }
  return out;
}

export function mealsOn(meals: Meal[], dateISO: string): Meal[] {
  return meals
    .filter((m) => m.date === dateISO)
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** % of daily reference value, e.g. 62 means 62% DV. */
export function percentDV(key: NutrientKey, value: number, goals: Goals): number {
  const target = targetFor(key, goals);
  return target > 0 ? (value / target) * 100 : 0;
}

/**
 * Average micronutrient coverage for a day: mean %DV across vitamin/mineral
 * "reach" nutrients, each capped at 100 so one huge nutrient can't hide gaps.
 */
export function microCoverage(totals: Nutrients, goals: Goals): number {
  const micros = NUTRIENT_META.filter(
    (m) => m.kind === 'reach' && (m.group === 'Vitamins' || m.group === 'Minerals'),
  );
  if (micros.length === 0) return 0;
  const sum = micros.reduce(
    (acc, m) => acc + Math.min(100, percentDV(m.key, totals[m.key], goals)),
    0,
  );
  return Math.round(sum / micros.length);
}

/** Consecutive days with at least one meal, ending today (or yesterday). */
export function currentStreak(meals: Meal[], today: string): number {
  const days = new Set(meals.map((m) => m.date));
  let cursor = days.has(today) ? today : addDaysISO(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export interface Insight {
  id: string;
  tone: 'good' | 'warn' | 'info';
  text: string;
}

/** Plain-language insights for one day's totals. */
export function dayInsights(totals: Nutrients, goals: Goals): Insight[] {
  const out: Insight[] = [];
  const pct = (k: NutrientKey) => percentDV(k, totals[k], goals);

  for (const meta of NUTRIENT_META.filter((m) => m.kind === 'limit')) {
    if (pct(meta.key) > 100) {
      out.push({
        id: `over-${meta.key}`,
        tone: 'warn',
        text: `${meta.label} melebihi batas harian (${Math.round(pct(meta.key))}% AKG). ${meta.tip}`,
      });
    }
  }
  if (pct('fiber') < 50) {
    out.push({ id: 'fiber-low', tone: 'info', text: `Serat masih rendah hari ini (${Math.round(pct('fiber'))}% AKG). ${META_BY_KEY.fiber.tip}` });
  }
  if (pct('protein') < 70) {
    out.push({ id: 'protein-low', tone: 'info', text: `Protein baru ${Math.round(pct('protein'))}% dari target. ${META_BY_KEY.protein.tip}` });
  }
  // The two weakest micronutrients, if notably low.
  const weak = NUTRIENT_META.filter(
    (m) => m.kind === 'reach' && (m.group === 'Vitamins' || m.group === 'Minerals'),
  )
    .map((m) => ({ meta: m, pct: pct(m.key) }))
    .filter((x) => x.pct < 40)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 2);
  for (const { meta, pct: p } of weak) {
    out.push({ id: `low-${meta.key}`, tone: 'info', text: `${meta.label} masih rendah (${Math.round(p)}% AKG). ${meta.tip}` });
  }
  const coverage = microCoverage(totals, goals);
  if (coverage >= 70) {
    out.push({ id: 'micro-good', tone: 'good', text: `Variasi bagus — rata-rata cakupan mikronutrien ${coverage}% AKG hari ini.` });
  }
  if (out.length === 0) {
    out.push({ id: 'balanced', tone: 'good', text: 'Sejauh ini seimbang. Pertahankan variasinya.' });
  }
  return out.slice(0, 5);
}

export function formatIDR(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatAmount(value: number): string {
  if (value >= 100) return String(Math.round(value));
  if (value >= 10) return String(Math.round(value * 10) / 10);
  return String(Math.round(value * 100) / 100);
}
