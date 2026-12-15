import type { Goals, NutrientKey, NutrientMeta, Nutrients } from '@/types';

/**
 * Daily reference targets.
 *
 * Sources:
 * - FDA Daily Values (21 CFR 101.9, updated 2016 label rule): carbs 275 g,
 *   fat 78 g, fiber 28 g, added sugar 50 g, saturated fat 20 g,
 *   cholesterol 300 mg, sodium 2,300 mg, vitamin A 900 mcg RAE,
 *   vitamin C 90 mg, vitamin D 20 mcg, vitamin E 15 mg, vitamin K 120 mcg,
 *   vitamin B6 1.7 mg, vitamin B12 2.4 mcg, folate 400 mcg DFE,
 *   calcium 1,300 mg, iron 18 mg, magnesium 420 mg, potassium 4,700 mg,
 *   zinc 11 mg. (FDA, "Daily Value on the Nutrition and Supplement Facts Labels")
 * - Indonesia AKG 2019 (Permenkes No. 28/2019): average energy need
 *   ~2,100 kcal/day and protein ~57 g/day are used as the default goals.
 *
 * These are population reference values shown as %DV — NOT personal medical
 * advice. Real needs vary with age, sex, body size and activity, which is
 * why calories/protein/water goals are editable in Settings.
 */
export const NUTRIENT_META: NutrientMeta[] = [
  // Macros — "reach" a daily target
  { key: 'calories', label: 'Kalori', unit: 'kkal', target: 2100, kind: 'reach', group: 'Macros', tip: 'Energi harian. Sesuaikan target di Pengaturan dengan aktivitasmu.' },
  { key: 'protein', label: 'Protein', unit: 'g', target: 57, kind: 'reach', group: 'Macros', tip: 'Coba ayam, telur, tempe, tahu, ikan, atau yogurt.' },
  { key: 'carbs', label: 'Karbohidrat', unit: 'g', target: 275, kind: 'reach', group: 'Macros', tip: 'Sumber utama: nasi, mi, roti, kentang, dan buah.' },
  { key: 'fat', label: 'Lemak total', unit: 'g', target: 78, kind: 'reach', group: 'Macros', tip: 'Pilih lemak tak jenuh: ikan, alpukat, kacang.' },
  { key: 'fiber', label: 'Serat', unit: 'g', target: 28, kind: 'reach', group: 'Macros', tip: 'Tambah sayur, tempe, buah, atau oatmeal untuk serat.' },
  // Vitamins — reach
  { key: 'vitaminA', label: 'Vitamin A', unit: 'mcg', target: 900, kind: 'reach', group: 'Vitamins', tip: 'Wortel, bayam, hati, dan telur kaya vitamin A.' },
  { key: 'vitaminC', label: 'Vitamin C', unit: 'mg', target: 90, kind: 'reach', group: 'Vitamins', tip: 'Jeruk, jambu, cabai, dan paprika membantu vitamin C dan penyerapan zat besi.' },
  { key: 'vitaminD', label: 'Vitamin D', unit: 'mcg', target: 20, kind: 'reach', group: 'Vitamins', tip: 'Ikan berlemak, telur, susu fortifikasi, dan sinar matahari.' },
  { key: 'vitaminE', label: 'Vitamin E', unit: 'mg', target: 15, kind: 'reach', group: 'Vitamins', tip: 'Kacang, biji-bijian, dan alpukat mengandung vitamin E.' },
  { key: 'vitaminK', label: 'Vitamin K', unit: 'mcg', target: 120, kind: 'reach', group: 'Vitamins', tip: 'Sayuran hijau seperti bayam dan kangkung sumber yang bagus.' },
  { key: 'vitaminB6', label: 'Vitamin B6', unit: 'mg', target: 1.7, kind: 'reach', group: 'Vitamins', tip: 'Ayam, ikan, pisang, dan kentang mengandung B6.' },
  { key: 'vitaminB12', label: 'Vitamin B12', unit: 'mcg', target: 2.4, kind: 'reach', group: 'Vitamins', tip: 'B12 berasal dari makanan hewani: daging, ikan, telur, susu.' },
  { key: 'folate', label: 'Folat', unit: 'mcg', target: 400, kind: 'reach', group: 'Vitamins', tip: 'Sayuran hijau, kacang-kacangan, dan alpukat menambah folat.' },
  // Minerals — reach
  { key: 'calcium', label: 'Kalsium', unit: 'mg', target: 1300, kind: 'reach', group: 'Minerals', tip: 'Susu, yogurt, keju, ikan teri, dan tahu membantu kalsium.' },
  { key: 'iron', label: 'Zat besi', unit: 'mg', target: 18, kind: 'reach', group: 'Minerals', tip: 'Daging, hati, bayam, tempe — pasangkan dengan vitamin C agar terserap baik.' },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg', target: 420, kind: 'reach', group: 'Minerals', tip: 'Kacang, tempe, alpukat, dan biji utuh menambah magnesium.' },
  { key: 'potassium', label: 'Kalium', unit: 'mg', target: 4700, kind: 'reach', group: 'Minerals', tip: 'Pisang, alpukat, kentang, dan sayur kaya kalium.' },
  { key: 'zinc', label: 'Zinc', unit: 'mg', target: 11, kind: 'reach', group: 'Minerals', tip: 'Daging sapi, kerang, kacang, dan biji labu mengandung zinc.' },
  // Limits — stay under
  { key: 'sodium', label: 'Natrium', unit: 'mg', target: 2300, kind: 'limit', group: 'Limits', tip: 'Waspadai kuah, kecap, sambal kemasan, dan mi instan.' },
  { key: 'addedSugar', label: 'Gula tambahan', unit: 'g', target: 50, kind: 'limit', group: 'Limits', tip: 'Minuman manis seperti kopi susu dan teh manis cepat menumpuk.' },
  { key: 'saturatedFat', label: 'Lemak jenuh', unit: 'g', target: 20, kind: 'limit', group: 'Limits', tip: 'Gorengan, santan kental, dan daging berlemak menaikkan lemak jenuh.' },
  { key: 'cholesterol', label: 'Kolesterol', unit: 'mg', target: 300, kind: 'limit', group: 'Limits', tip: 'Kuning telur dan jeroan adalah sumber terbesar.' },
];

export const META_BY_KEY: Record<NutrientKey, NutrientMeta> = Object.fromEntries(
  NUTRIENT_META.map((m) => [m.key, m]),
) as Record<NutrientKey, NutrientMeta>;

export const ZERO_NUTRIENTS: Nutrients = {
  calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0,
  addedSugar: 0, saturatedFat: 0, cholesterol: 0, sodium: 0,
  vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0, vitaminK: 0,
  vitaminB6: 0, vitaminB12: 0, folate: 0,
  calcium: 0, iron: 0, magnesium: 0, potassium: 0, zinc: 0,
};

/** Default goals: AKG 2019 average energy/protein; water ~2 L/day. */
export const DEFAULT_GOALS: Goals = { calories: 2100, protein: 57, waterMl: 2000 };

/**
 * Effective target for a nutrient, applying the user's editable goals
 * for calories and protein on top of the reference values.
 */
export function targetFor(key: NutrientKey, goals: Goals): number {
  if (key === 'calories') return goals.calories;
  if (key === 'protein') return goals.protein;
  return META_BY_KEY[key].target;
}
