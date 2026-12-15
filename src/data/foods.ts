import { ZERO_NUTRIENTS } from './nutrients';
import type { FoodPreset, FoodTag, Nutrients } from '@/types';

/**
 * Preset Indonesian foods with ESTIMATED nutrient profiles per serving.
 *
 * Estimates are modelled on USDA FoodData Central entries for comparable
 * dishes/ingredients, adjusted for typical Indonesian portions (rice-based
 * plates ~200 g cooked rice, coconut-milk and fried preparations, etc.).
 * Real values vary a lot by recipe and warung — treat these as a practical
 * tracking estimate, not lab data. Add your own foods here: copy a block,
 * change the numbers, done. (README exercise #2.)
 */
const n = (partial: Partial<Nutrients>): Nutrients => ({ ...ZERO_NUTRIENTS, ...partial });

export const FOOD_PRESETS: FoodPreset[] = [
  {
    id: 'nasi-padang', tags: ['tinggi-protein'], name: 'Nasi Padang', emoji: '🍛', serving: '1 porsi',
    description: 'Nasi, rendang, sayur nangka, sambal, kerupuk', defaultCostIDR: 28000,
    nutrients: n({ calories: 780, protein: 38, carbs: 92, fat: 28, fiber: 6, addedSugar: 4, saturatedFat: 11, cholesterol: 95, sodium: 1450, vitaminA: 180, vitaminC: 18, vitaminD: 0.4, vitaminE: 2.1, vitaminK: 25, vitaminB6: 0.5, vitaminB12: 2.1, folate: 85, calcium: 120, iron: 4.2, magnesium: 85, potassium: 980, zinc: 5.5 }),
  },
  {
    id: 'ayam-geprek', tags: ['tinggi-protein'], name: 'Ayam Geprek + Nasi', emoji: '🍗', serving: '1 porsi',
    description: 'Ayam goreng geprek, sambal bawang, nasi', defaultCostIDR: 20000,
    nutrients: n({ calories: 720, protein: 34, carbs: 78, fat: 30, fiber: 4, addedSugar: 3, saturatedFat: 8, cholesterol: 110, sodium: 1250, vitaminA: 90, vitaminC: 12, vitaminD: 0.3, vitaminE: 1.4, vitaminK: 18, vitaminB6: 0.6, vitaminB12: 0.6, folate: 60, calcium: 70, iron: 2.8, magnesium: 70, potassium: 760, zinc: 2.8 }),
  },
  {
    id: 'soto-ayam', tags: ['tinggi-protein'], name: 'Soto Ayam + Nasi', emoji: '🍲', serving: '1 mangkuk + nasi',
    description: 'Sup ayam kunyit, telur, tauge', defaultCostIDR: 22000,
    nutrients: n({ calories: 520, protein: 28, carbs: 58, fat: 18, fiber: 5, addedSugar: 2, saturatedFat: 5, cholesterol: 85, sodium: 1380, vitaminA: 240, vitaminC: 22, vitaminD: 0.5, vitaminE: 1.8, vitaminK: 30, vitaminB6: 0.5, vitaminB12: 0.8, folate: 70, calcium: 90, iron: 2.6, magnesium: 75, potassium: 820, zinc: 2.4 }),
  },
  {
    id: 'gado-gado', tags: ['vegetarian', 'tinggi-serat'], name: 'Gado-Gado', emoji: '🥗', serving: '1 porsi',
    description: 'Sayuran, telur, tahu, saus kacang', defaultCostIDR: 18000,
    nutrients: n({ calories: 540, protein: 20, carbs: 52, fat: 28, fiber: 11, addedSugar: 9, saturatedFat: 4, cholesterol: 55, sodium: 820, vitaminA: 520, vitaminC: 38, vitaminD: 0.6, vitaminE: 4.5, vitaminK: 95, vitaminB6: 0.4, vitaminB12: 0.7, folate: 160, calcium: 180, iron: 3.8, magnesium: 140, potassium: 1050, zinc: 2.2 }),
  },
  {
    id: 'rendang-nasi', tags: ['tinggi-protein'], name: 'Rendang + Nasi', emoji: '🥩', serving: '1 porsi',
    description: 'Rendang sapi dengan nasi', defaultCostIDR: 35000,
    nutrients: n({ calories: 820, protein: 42, carbs: 88, fat: 32, fiber: 5, addedSugar: 3, saturatedFat: 13, cholesterol: 120, sodium: 1150, vitaminA: 120, vitaminC: 8, vitaminD: 0.5, vitaminE: 1.6, vitaminK: 14, vitaminB6: 0.7, vitaminB12: 3.4, folate: 55, calcium: 80, iron: 5.1, magnesium: 90, potassium: 1020, zinc: 8.5 }),
  },
  {
    id: 'nasi-goreng', tags: [], name: 'Nasi Goreng', emoji: '🍚', serving: '1 porsi',
    description: 'Nasi goreng dengan telur dan ayam', defaultCostIDR: 25000,
    nutrients: n({ calories: 680, protein: 22, carbs: 94, fat: 24, fiber: 4, addedSugar: 5, saturatedFat: 6, cholesterol: 150, sodium: 1420, vitaminA: 160, vitaminC: 14, vitaminD: 0.7, vitaminE: 2.4, vitaminK: 22, vitaminB6: 0.4, vitaminB12: 0.9, folate: 65, calcium: 75, iron: 3.0, magnesium: 68, potassium: 640, zinc: 2.6 }),
  },
  {
    id: 'mie-goreng', tags: [], name: 'Mie Goreng', emoji: '🍜', serving: '1 porsi',
    description: 'Mi goreng, telur, sayuran', defaultCostIDR: 22000,
    nutrients: n({ calories: 640, protein: 20, carbs: 86, fat: 24, fiber: 5, addedSugar: 6, saturatedFat: 7, cholesterol: 95, sodium: 1680, vitaminA: 140, vitaminC: 16, vitaminD: 0.4, vitaminE: 2.0, vitaminK: 28, vitaminB6: 0.35, vitaminB12: 0.7, folate: 58, calcium: 85, iron: 2.9, magnesium: 62, potassium: 580, zinc: 2.3 }),
  },
  {
    id: 'tempe-goreng', tags: ['vegetarian', 'tinggi-protein', 'rendah-kalori', 'camilan', 'tinggi-serat'], name: 'Tempe Goreng', emoji: '🍘', serving: '2 potong',
    description: 'Tempe goreng, protein nabati dan serat', defaultCostIDR: 8000,
    nutrients: n({ calories: 220, protein: 14, carbs: 12, fat: 13, fiber: 5, addedSugar: 1, saturatedFat: 2, cholesterol: 0, sodium: 320, vitaminA: 10, vitaminC: 2, vitaminE: 1.2, vitaminK: 12, vitaminB6: 0.25, vitaminB12: 0.1, folate: 70, calcium: 110, iron: 2.4, magnesium: 95, potassium: 560, zinc: 1.6 }),
  },
  {
    id: 'telur-dadar', tags: ['sarapan', 'tinggi-protein', 'rendah-kalori'], name: 'Telur Dadar', emoji: '🍳', serving: '2 butir',
    description: 'Telur dadar khas Indonesia', defaultCostIDR: 10000,
    nutrients: n({ calories: 210, protein: 13, carbs: 2, fat: 16, addedSugar: 1, saturatedFat: 5, cholesterol: 372, sodium: 340, vitaminA: 180, vitaminD: 2.2, vitaminE: 1.1, vitaminK: 8, vitaminB6: 0.12, vitaminB12: 1.1, folate: 48, calcium: 56, iron: 1.8, magnesium: 12, potassium: 138, zinc: 1.3 }),
  },
  {
    id: 'ayam-bakar', tags: ['tinggi-protein'], name: 'Ayam Bakar + Nasi', emoji: '🍗', serving: '1 porsi',
    description: 'Ayam bakar, nasi, lalapan, sambal', defaultCostIDR: 30000,
    nutrients: n({ calories: 650, protein: 40, carbs: 72, fat: 20, fiber: 5, addedSugar: 4, saturatedFat: 5, cholesterol: 115, sodium: 980, vitaminA: 200, vitaminC: 20, vitaminD: 0.4, vitaminE: 2.2, vitaminK: 26, vitaminB6: 0.7, vitaminB12: 0.7, folate: 68, calcium: 85, iron: 3.1, magnesium: 88, potassium: 920, zinc: 3.2 }),
  },
  {
    id: 'ikan-bakar', tags: ['tinggi-protein'], name: 'Ikan Bakar + Nasi', emoji: '🐟', serving: '1 porsi',
    description: 'Ikan bakar, nasi, sayuran', defaultCostIDR: 32000,
    nutrients: n({ calories: 600, protein: 38, carbs: 70, fat: 16, fiber: 5, addedSugar: 3, saturatedFat: 3.5, cholesterol: 80, sodium: 860, vitaminA: 150, vitaminC: 24, vitaminD: 6.5, vitaminE: 2.6, vitaminK: 20, vitaminB6: 0.6, vitaminB12: 3.8, folate: 60, calcium: 160, iron: 2.2, magnesium: 95, potassium: 1080, zinc: 1.8 }),
  },
  {
    id: 'bubur-ayam', tags: ['sarapan'], name: 'Bubur Ayam', emoji: '🥣', serving: '1 mangkuk',
    description: 'Bubur ayam, telur, cakwe', defaultCostIDR: 15000,
    nutrients: n({ calories: 420, protein: 20, carbs: 58, fat: 12, fiber: 3, addedSugar: 2, saturatedFat: 3, cholesterol: 70, sodium: 1180, vitaminA: 110, vitaminC: 6, vitaminD: 0.3, vitaminE: 1.0, vitaminK: 10, vitaminB6: 0.35, vitaminB12: 0.5, folate: 45, calcium: 60, iron: 2.0, magnesium: 55, potassium: 520, zinc: 2.0 }),
  },
  {
    id: 'sate-ayam', tags: ['tinggi-protein'], name: 'Sate Ayam + Lontong', emoji: '🍢', serving: '10 tusuk',
    description: 'Sate ayam, saus kacang, lontong', defaultCostIDR: 28000,
    nutrients: n({ calories: 560, protein: 36, carbs: 48, fat: 24, fiber: 4, addedSugar: 10, saturatedFat: 6, cholesterol: 90, sodium: 920, vitaminA: 80, vitaminC: 5, vitaminD: 0.3, vitaminE: 2.8, vitaminK: 12, vitaminB6: 0.55, vitaminB12: 0.6, folate: 52, calcium: 70, iron: 2.7, magnesium: 92, potassium: 780, zinc: 2.9 }),
  },
  {
    id: 'bakso', tags: ['tinggi-protein'], name: 'Bakso Sapi', emoji: '🍜', serving: '1 mangkuk',
    description: 'Bakso sapi dengan mi', defaultCostIDR: 20000,
    nutrients: n({ calories: 580, protein: 26, carbs: 64, fat: 22, fiber: 4, addedSugar: 4, saturatedFat: 8, cholesterol: 65, sodium: 1750, vitaminA: 90, vitaminC: 10, vitaminD: 0.2, vitaminE: 1.3, vitaminK: 16, vitaminB6: 0.3, vitaminB12: 1.2, folate: 40, calcium: 65, iron: 3.4, magnesium: 58, potassium: 620, zinc: 4.2 }),
  },
  {
    id: 'sayur-asem', tags: ['vegetarian', 'tinggi-serat'], name: 'Sayur Asem + Nasi + Tempe', emoji: '🍲', serving: '1 porsi',
    description: 'Sayur asem, nasi, tempe', defaultCostIDR: 16000,
    nutrients: n({ calories: 480, protein: 14, carbs: 78, fat: 12, fiber: 8, addedSugar: 5, saturatedFat: 2.5, cholesterol: 15, sodium: 940, vitaminA: 310, vitaminC: 42, vitaminD: 0.1, vitaminE: 2.9, vitaminK: 68, vitaminB6: 0.38, vitaminB12: 0.3, folate: 110, calcium: 130, iron: 3.2, magnesium: 110, potassium: 960, zinc: 1.9 }),
  },
  {
    id: 'oatmeal-pisang', tags: ['sarapan', 'vegetarian', 'tinggi-serat', 'rendah-kalori'], name: 'Oatmeal + Pisang + Susu', emoji: '🥣', serving: '1 mangkuk',
    description: 'Oatmeal, pisang, susu', defaultCostIDR: 20000,
    nutrients: n({ calories: 350, protein: 11, carbs: 62, fat: 7, fiber: 9, addedSugar: 8, saturatedFat: 1.8, cholesterol: 12, sodium: 140, vitaminA: 20, vitaminC: 9, vitaminD: 1.2, vitaminE: 0.6, vitaminK: 4, vitaminB6: 0.3, vitaminB12: 0.9, folate: 38, calcium: 260, iron: 2.6, magnesium: 105, potassium: 640, zinc: 1.8 }),
  },
  {
    id: 'yogurt-buah', tags: ['sarapan', 'camilan', 'vegetarian', 'rendah-kalori'], name: 'Greek Yogurt + Buah', emoji: '🍓', serving: '1 cup',
    description: 'Yogurt dengan buah campur', defaultCostIDR: 22000,
    nutrients: n({ calories: 220, protein: 14, carbs: 30, fat: 5, fiber: 4, addedSugar: 12, saturatedFat: 3, cholesterol: 20, sodium: 110, vitaminA: 60, vitaminC: 28, vitaminD: 1.5, vitaminE: 0.8, vitaminK: 3, vitaminB6: 0.12, vitaminB12: 1.4, folate: 28, calcium: 320, iron: 0.4, magnesium: 36, potassium: 480, zinc: 1.4 }),
  },
  {
    id: 'kopi-susu', tags: ['camilan', 'rendah-kalori'], name: 'Kopi Susu', emoji: '☕', serving: '1 gelas (250 ml)',
    description: 'Kopi susu es manis', defaultCostIDR: 18000,
    nutrients: n({ calories: 180, protein: 5, carbs: 28, fat: 6, addedSugar: 22, saturatedFat: 3.5, cholesterol: 18, sodium: 95, vitaminA: 70, vitaminC: 1, vitaminD: 0.8, vitaminE: 0.2, vitaminK: 2, vitaminB6: 0.05, vitaminB12: 0.8, folate: 12, calcium: 190, iron: 0.2, magnesium: 28, potassium: 420, zinc: 0.7 }),
  },
  {
    id: 'pisang', tags: ['camilan', 'vegetarian', 'rendah-kalori', 'tinggi-serat'], name: 'Pisang', emoji: '🍌', serving: '1 buah sedang',
    description: 'Pisang — gula alami, bukan gula tambahan', defaultCostIDR: 5000,
    nutrients: n({ calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3.1, saturatedFat: 0.1, sodium: 1, vitaminA: 8, vitaminC: 10, vitaminE: 0.1, vitaminK: 0.6, vitaminB6: 0.43, folate: 24, calcium: 6, iron: 0.3, magnesium: 32, potassium: 422, zinc: 0.2 }),
  },
  {
    id: 'alpukat', tags: ['camilan', 'vegetarian', 'rendah-kalori', 'tinggi-serat'], name: 'Alpukat', emoji: '🥑', serving: '1 buah sedang',
    description: 'Alpukat — lemak sehat dan serat', defaultCostIDR: 15000,
    nutrients: n({ calories: 240, protein: 3, carbs: 13, fat: 22, fiber: 10, saturatedFat: 3, sodium: 10, vitaminA: 11, vitaminC: 15, vitaminE: 3.2, vitaminK: 32, vitaminB6: 0.39, folate: 121, calcium: 18, iron: 0.8, magnesium: 44, potassium: 728, zinc: 0.9 }),
  },
];

export function foodById(id: string): FoodPreset | undefined {
  return FOOD_PRESETS.find((f) => f.id === id);
}

/** Categories shown as circles/chips on the Jelajahi (Explore) screen. */
export const FOOD_CATEGORIES: { id: FoodTag | 'semua'; label: string; emoji: string }[] = [
  { id: 'semua', label: 'Semua', emoji: '🍱' },
  { id: 'tinggi-protein', label: 'Tinggi Protein', emoji: '💪' },
  { id: 'rendah-kalori', label: 'Rendah Kalori', emoji: '🔥' },
  { id: 'vegetarian', label: 'Vegetarian', emoji: '🥗' },
  { id: 'sarapan', label: 'Sarapan', emoji: '🌅' },
  { id: 'camilan', label: 'Camilan', emoji: '🍌' },
  { id: 'tinggi-serat', label: 'Tinggi Serat', emoji: '🌾' },
];
