import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BentoCard, Chip, NutrientBar, SectionTitle } from '@/components/ui';
import { FOOD_PRESETS, foodById } from '@/data/foods';
import { META_BY_KEY, NUTRIENT_META, ZERO_NUTRIENTS } from '@/data/nutrients';
import { newMealId, useStore } from '@/hooks/useStore';
import { colors, radius, spacing } from '@/theme';
import type { Meal, MealType, NutrientKey, Nutrients } from '@/types';
import { isValidISODate, todayISO } from '@/utils/date';
import { formatAmount, formatIDR, percentDV, scaleNutrients } from '@/utils/nutrition';

const MEAL_TYPES: { id: MealType; label: string }[] = [
  { id: 'breakfast', label: 'Sarapan' },
  { id: 'lunch', label: 'Makan Siang' },
  { id: 'dinner', label: 'Makan Malam' },
  { id: 'snack', label: 'Camilan' },
];
const PORTIONS = [0.5, 1, 1.5, 2];
const EMOJIS = ['🍱', '🍛', '🍗', '🍲', '🥗', '🍜', '🍳', '🐟', '🥑', '🍌', '☕', '🍓'];
const MACRO_FIELDS: NutrientKey[] = [
  'calories', 'protein', 'carbs', 'fat', 'fiber',
  'addedSugar', 'saturatedFat', 'cholesterol', 'sodium',
];
const MICRO_FIELDS = NUTRIENT_META.filter(
  (m) => m.group === 'Vitamins' || m.group === 'Minerals',
).map((m) => m.key);

function guessMealType(): MealType {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Meal detail / add / edit modal.
 * Reached from Jelajahi with ?foodId=… (preset detail: macro+micro profile,
 * portion, meal type, save), from the custom CTA with ?mode=custom, or
 * with ?mealId=… to edit an existing entry.
 */
export default function MealFormScreen() {
  const router = useRouter();
  const { mealId, foodId: foodIdParam, mode: modeParam } =
    useLocalSearchParams<{ mealId?: string; foodId?: string; mode?: string }>();
  const { state, addMeal, updateMeal, deleteMeal } = useStore();
  const existing = mealId ? state.meals.find((m) => m.id === mealId) : undefined;

  const [mode, setMode] = useState<'preset' | 'custom'>(
    modeParam === 'custom' || (existing && !existing.foodId) ? 'custom' : 'preset',
  );
  const [foodId] = useState<string>(
    existing?.foodId ?? foodIdParam ?? FOOD_PRESETS[0].id,
  );
  const [portion, setPortion] = useState(existing?.portion ?? 1);
  const [name, setName] = useState(existing?.name ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '🍱');
  const [mealType, setMealType] = useState<MealType>(existing?.mealType ?? guessMealType());
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [time, setTime] = useState(existing?.time ?? nowTime());
  const [cost, setCost] = useState(
    existing
      ? String(existing.costIDR)
      : String((foodById(foodIdParam ?? '') ?? FOOD_PRESETS[0]).defaultCostIDR),
  );
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [showMicros, setShowMicros] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  // Custom-mode nutrient inputs, as strings so typing feels natural.
  const [custom, setCustom] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (existing && !existing.foodId) {
      for (const k of Object.keys(ZERO_NUTRIENTS) as NutrientKey[]) {
        init[k] = existing.nutrients[k] ? String(existing.nutrients[k]) : '';
      }
    }
    return init;
  });

  const preset = foodById(foodId) ?? FOOD_PRESETS[0];
  const presetNutrients = useMemo(
    () => scaleNutrients(preset.nutrients, portion),
    [preset, portion],
  );


  // Strongest micronutrients in this portion, for the detail summary.
  const topMicros = useMemo(
    () =>
      NUTRIENT_META.filter((m) => m.group === 'Vitamins' || m.group === 'Minerals')
        .map((meta) => ({ meta, pct: percentDV(meta.key, presetNutrients[meta.key], state.goals) }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 5),
    [presetNutrients, state.goals],
  );

  const selectPortion = (p: number) => {
    setPortion(p);
    if (!existing) setCost(String(Math.round(preset.defaultCostIDR * p)));
  };

  const save = () => {
    if (!isValidISODate(date)) {
      setError('Tanggal harus valid dengan format YYYY-MM-DD.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      setError('Waktu harus format HH:mm (24 jam), mis. 12:30.');
      return;
    }

    let nutrients: Nutrients;
    let mealName: string;
    let mealEmoji: string;
    if (mode === 'preset') {
      nutrients = presetNutrients;
      mealName = preset.name;
      mealEmoji = preset.emoji;
    } else {
      if (!name.trim()) {
        setError('Beri nama untuk makanan kustommu.');
        return;
      }
      nutrients = { ...ZERO_NUTRIENTS };
      for (const k of Object.keys(ZERO_NUTRIENTS) as NutrientKey[]) {
        const v = Number((custom[k] ?? '').replace(',', '.'));
        nutrients[k] = Number.isFinite(v) && v > 0 ? v : 0;
      }
      if (nutrients.calories <= 0) {
        setError('Makanan kustom minimal perlu nilai kalori.');
        return;
      }
      mealName = name.trim();
      mealEmoji = emoji;
    }

    const meal: Meal = {
      id: existing?.id ?? newMealId(),
      foodId: mode === 'preset' ? preset.id : undefined,
      name: mealName,
      emoji: mealEmoji,
      mealType,
      date,
      time,
      portion: mode === 'preset' ? portion : 1,
      nutrients,
      costIDR: Math.max(0, Math.round(Number(cost) || 0)),
      rating: rating > 0 ? rating : undefined,
      notes: notes.trim() || undefined,
    };
    if (existing) updateMeal(meal);
    else addMeal(meal);
    router.back();
  };

  const nutrientInput = (key: NutrientKey) => {
    const meta = NUTRIENT_META.find((m) => m.key === key);
    if (!meta) return null;
    return (
      <View key={key} style={styles.fieldHalf}>
        <Text style={styles.fieldLabel}>
          {meta.label} ({meta.unit})
        </Text>
        <TextInput
          value={custom[key] ?? ''}
          onChangeText={(v) => setCustom((c) => ({ ...c, [key]: v }))}
          keyboardType="numeric"
          inputMode="decimal"
          placeholder="0"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
          {existing ? 'Ubah makanan' : mode === 'custom' ? 'Makanan kustom' : preset.name}
        </Text>

        {mode === 'preset' ? (
          <BentoCard index={0}>
            <View style={styles.heroVisual}>
              <Text style={styles.heroEmoji}>{preset.emoji}</Text>
              <View style={styles.kcalBadge}>
                <Text style={styles.kcalBadgeText}>
                  🔥 {Math.round(presetNutrients.calories)} kkal
                </Text>
              </View>
            </View>
            <Text style={styles.presetDesc}>
              {preset.description} · {preset.serving}
            </Text>

            <SectionTitle>Porsi</SectionTitle>
            <View style={styles.chipRow}>
              {PORTIONS.map((p) => (
                <Chip
                  key={p}
                  label={`${p}× porsi`}
                  selected={portion === p}
                  onPress={() => selectPortion(p)}
                />
              ))}
            </View>

            <View style={styles.nutrientBlock}>
              {(['protein', 'carbs', 'fat', 'fiber'] as const).map((key) => (
                <NutrientBar
                  key={key}
                  meta={META_BY_KEY[key]}
                  value={presetNutrients[key]}
                  goals={state.goals}
                />
              ))}
            </View>

            <SectionTitle>Mikronutrien terkuat</SectionTitle>
            <View style={styles.nutrientBlock}>
              {topMicros.map(({ meta }) => (
                <NutrientBar
                  key={meta.key}
                  meta={meta}
                  value={presetNutrients[meta.key]}
                  goals={state.goals}
                />
              ))}
            </View>
            <Text style={styles.footnote}>
              Profil vitamin dan mineral lengkap ikut terhitung otomatis (nilai perkiraan,
              % terhadap AKG).
            </Text>
            {!existing && (
              <Pressable onPress={() => setMode('custom')} style={styles.switchLink}>
                <Text style={styles.switchLinkText}>Buat makanan kustom saja →</Text>
              </Pressable>
            )}
          </BentoCard>
        ) : (
          <BentoCard index={0}>
            <SectionTitle>Makanan kustom</SectionTitle>
            <Text style={styles.fieldLabel}>Nama</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="mis. Nasi warteg"
              placeholderTextColor={colors.muted}
              style={[styles.input, { marginBottom: spacing.md }]}
            />
            <Text style={styles.fieldLabel}>Emoji</Text>
            <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
              {EMOJIS.map((e) => (
                <Chip key={e} label={e} selected={emoji === e} onPress={() => setEmoji(e)} />
              ))}
            </View>
            <Text style={styles.fieldLabel}>Makro & batas</Text>
            <View style={styles.fieldGrid}>{MACRO_FIELDS.map(nutrientInput)}</View>
            <Pressable onPress={() => setShowMicros((v) => !v)} style={styles.toggleBtn}>
              <Text style={styles.toggleText}>
                {showMicros ? '▾ Sembunyikan' : '▸ Tambah'} vitamin & mineral (opsional)
              </Text>
            </Pressable>
            {showMicros && <View style={styles.fieldGrid}>{MICRO_FIELDS.map(nutrientInput)}</View>}
            {!existing && (
              <Pressable onPress={() => setMode('preset')} style={styles.switchLink}>
                <Text style={styles.switchLinkText}>← Pilih dari daftar makanan</Text>
              </Pressable>
            )}
          </BentoCard>
        )}

        <BentoCard index={1}>
          <SectionTitle>Detail</SectionTitle>
          <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
            {MEAL_TYPES.map((t) => (
              <Chip
                key={t.id}
                label={t.label}
                selected={mealType === t.id}
                onPress={() => setMealType(t.id)}
              />
            ))}
          </View>
          <View style={styles.fieldGrid}>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>Tanggal (YYYY-MM-DD)</Text>
              <TextInput value={date} onChangeText={setDate} style={styles.input} />
            </View>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>Waktu (HH:mm)</Text>
              <TextInput value={time} onChangeText={setTime} style={styles.input} />
            </View>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>Harga (Rp)</Text>
              <TextInput
                value={cost}
                onChangeText={setCost}
                keyboardType="numeric"
                inputMode="numeric"
                style={styles.input}
              />
            </View>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>
                Penilaian {rating ? `· ${'★'.repeat(rating)}` : ''}
              </Text>
              <View style={styles.starRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setRating(rating === s ? 0 : s)}>
                    <Text style={[styles.star, s <= rating && styles.starOn]}>★</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
          <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>Catatan</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Opsional — mis. sambal ekstra, makan bareng tim"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          {cost !== '' && Number(cost) > 0 && (
            <Text style={styles.footnote}>Harga: {formatIDR(Number(cost))}</Text>
          )}
        </BentoCard>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={styles.saveBtn} onPress={save}>
          <Text style={styles.saveText}>{existing ? 'Simpan perubahan' : 'Tambah ke JoBento'}</Text>
        </Pressable>
        <Pressable style={styles.cancelBtn} onPress={() => router.back()}>
          <Text style={styles.cancelText}>Batal</Text>
        </Pressable>

        {existing &&
          (confirmDelete ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>Hapus makanan ini?</Text>
              <View style={styles.confirmBtns}>
                <Pressable style={styles.cancelBtnSmall} onPress={() => setConfirmDelete(false)}>
                  <Text style={styles.cancelText}>Batal</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteBtn}
                  onPress={() => {
                    deleteMeal(existing.id);
                    router.back();
                  }}>
                  <Text style={styles.saveText}>Hapus</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable style={styles.deleteLink} onPress={() => setConfirmDelete(true)}>
              <Text style={styles.deleteLinkText}>Hapus makanan</Text>
            </Pressable>
          ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  heroVisual: {
    height: 150,
    borderRadius: radius.lg,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  heroEmoji: { fontSize: 72 },
  kcalBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  kcalBadgeText: { fontSize: 12.5, fontWeight: '800', color: colors.accentDark },
  presetDesc: { fontSize: 13, color: colors.muted, marginBottom: spacing.md },
  nutrientBlock: { marginTop: spacing.sm, marginBottom: spacing.md },
  switchLink: { paddingTop: spacing.md },
  switchLinkText: { color: colors.accentDark, fontWeight: '800', fontSize: 13.5 },
  footnote: { marginTop: spacing.xs, fontSize: 11.5, color: colors.muted },
  fieldLabel: { fontSize: 10.5, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 5 },
  input: {
    backgroundColor: colors.cardWarm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 3,
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.ink,
  },
  fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fieldHalf: { width: '48%', flexGrow: 1 },
  toggleBtn: { paddingVertical: spacing.md },
  toggleText: { color: colors.accentDark, fontWeight: '800', fontSize: 13.5 },
  starRow: { flexDirection: 'row', gap: 2, paddingVertical: 4 },
  star: { fontSize: 26, color: '#D8D8DE' },
  starOn: { color: colors.yellow },
  error: { color: colors.danger, fontWeight: '700', fontSize: 13.5 },
  saveBtn: {
    backgroundColor: colors.black,
    borderRadius: 20,
    paddingVertical: spacing.lg + 2,
    alignItems: 'center',
  },
  saveText: { color: colors.onBlack, fontWeight: '800', fontSize: 15.5 },
  cancelBtn: { alignItems: 'center', paddingVertical: spacing.sm },
  cancelText: { color: colors.muted, fontWeight: '600', fontSize: 14 },
  deleteLink: { alignItems: 'center', paddingVertical: spacing.sm },
  deleteLinkText: { color: colors.danger, fontWeight: '600', fontSize: 14 },
  confirmBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  confirmText: { fontWeight: '600', color: colors.ink },
  confirmBtns: { flexDirection: 'row', gap: spacing.sm },
  cancelBtnSmall: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  deleteBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.danger,
  },
});
