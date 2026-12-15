import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { TiltCard } from '@/components/TiltCard';
import { Chip, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { FOOD_CATEGORIES, FOOD_PRESETS, foodById } from '@/data/foods';
import { accentGlow, cardShadow, colors, radius, spacing } from '@/theme';
import type { FoodPreset, FoodTag } from '@/types';
import { formatAmount, formatIDR } from '@/utils/nutrition';

/**
 * Jelajahi (Explore) tab — the add-meal flow, adapted from Juan's Dribbble
 * reference: search at the top, circular categories, one featured card,
 * then a clean 2-column meal grid with "+" buttons.
 *
 * Flow: search / pick a category → tap a food → detail + portion in
 * /meal-form → save. Custom meals stay one tap away at the bottom.
 * Learning note: filtering is plain useMemo over the preset list — no
 * search library needed for 20 items.
 */

const RECENT_KEY = 'jobento:recent-searches';
type CalorieRange = 'semua' | 'ringan' | 'sedang' | 'berat';
type SortMode = 'relevan' | 'protein' | 'kalori';

const CALORIE_PILLS: { id: CalorieRange; label: string; test: (kcal: number) => boolean }[] = [
  { id: 'semua', label: 'Semua kalori', test: () => true },
  { id: 'ringan', label: '< 300 kkal', test: (k) => k < 300 },
  { id: 'sedang', label: '300–550 kkal', test: (k) => k >= 300 && k <= 550 },
  { id: 'berat', label: '> 550 kkal', test: (k) => k > 550 },
];

const SORT_LABEL: Record<SortMode, string> = {
  relevan: 'Relevan',
  protein: 'Protein tertinggi',
  kalori: 'Kalori terendah',
};

/** Pastel tones standing in for food photography (no photo assets). */
const VISUAL_TONES = ['#FFE9D6', '#E1E8FD', '#EAF6DC', '#FDE8E9', '#FFF3D6', '#EDE9FD'];
const toneFor = (id: string) =>
  VISUAL_TONES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % VISUAL_TONES.length];

export default function ExploreScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [category, setCategory] = useState<FoodTag | 'semua'>('semua');
  const [range, setRange] = useState<CalorieRange>('semua');
  const [sort, setSort] = useState<SortMode>('relevan');
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY)
      .then((raw) => {
        if (raw) setRecents(JSON.parse(raw) as string[]);
      })
      .catch(() => {});
  }, []);

  const rememberSearch = (term: string) => {
    const t = term.trim().toLowerCase();
    if (t.length < 2) return;
    setRecents((prev) => {
      const next = [t, ...prev.filter((r) => r !== t)].slice(0, 5);
      AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const browsing = !query.trim() && category === 'semua' && range === 'semua';
  const featured = foodById('ayam-bakar') ?? FOOD_PRESETS[0];

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pill = CALORIE_PILLS.find((p) => p.id === range) ?? CALORIE_PILLS[0];
    const list = FOOD_PRESETS.filter(
      (f) =>
        (category === 'semua' || f.tags.includes(category)) &&
        pill.test(f.nutrients.calories) &&
        (!q ||
          f.name.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q)),
    );
    if (sort === 'protein') list.sort((a, b) => b.nutrients.protein - a.nutrients.protein);
    if (sort === 'kalori') list.sort((a, b) => a.nutrients.calories - b.nutrients.calories);
    return list;
  }, [query, category, range, sort]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return FOOD_PRESETS.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 3);
  }, [query]);

  const openFood = (food: FoodPreset) => {
    rememberSearch(query);
    router.push({ pathname: '/meal-form', params: { foodId: food.id } });
  };

  const cycleSort = () =>
    setSort((s) => (s === 'relevan' ? 'protein' : s === 'protein' ? 'kalori' : 'relevan'));

  const activeCategory = FOOD_CATEGORIES.find((c) => c.id === category);

  return (
    <Screen>
      <View>
        <Text style={styles.title}>Jelajahi</Text>
        <Text style={styles.subtitle}>Cari makanan, lalu tambahkan ke catatanmu.</Text>
      </View>

      {/* Search — orange outline while focused, like the reference */}
      <View style={[styles.searchBox, focused && styles.searchBoxFocused]}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => rememberSearch(query)}
          placeholder="Cari makanan… mis. soto, tempe, kopi"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={styles.searchInput}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Hapus pencarian">
            <Text style={styles.clearIcon}>✕</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Recent searches + quick calorie shortcuts (search-entry state) */}
      {!query.trim() && (
        <View style={styles.quickBlock}>
          {recents.length > 0 && (
            <>
              <Text style={styles.quickLabel}>Pencarian terakhir</Text>
              <View style={styles.chipRow}>
                {recents.map((r) => (
                  <Chip key={r} label={r} onPress={() => setQuery(r)} />
                ))}
              </View>
            </>
          )}
          <View style={styles.chipRow}>
            {CALORIE_PILLS.map((p) => (
              <Chip
                key={p.id}
                label={p.label}
                selected={range === p.id}
                onPress={() => setRange(p.id)}
              />
            ))}
          </View>
        </View>
      )}

      {/* Live suggestions while typing */}
      {suggestions.length > 0 && (
        <View style={styles.suggestBox}>
          {suggestions.map((f) => (
            <Pressable key={f.id} style={styles.suggestRow} onPress={() => openFood(f)}>
              <Text style={styles.suggestEmoji}>{f.emoji}</Text>
              <Text style={styles.suggestName}>{f.name}</Text>
              <Text style={styles.suggestKcal}>🔥 {f.nutrients.calories} kkal</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Circular categories */}
      <View>
        <SectionTitle
          right={
            category !== 'semua' ? (
              <Pressable onPress={() => setCategory('semua')} hitSlop={8}>
                <Text style={styles.seeAll}>Lihat Semua</Text>
              </Pressable>
            ) : undefined
          }>
          Kategori
        </SectionTitle>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}>
          {FOOD_CATEGORIES.map((c) => {
            const selected = category === c.id;
            return (
              <Pressable
                key={c.id}
                style={styles.categoryItem}
                onPress={() => setCategory(c.id)}>
                <View style={[styles.categoryCircle, selected && styles.categoryCircleSelected]}>
                  <Text style={styles.categoryEmoji}>{c.emoji}</Text>
                </View>
                <Text style={[styles.categoryLabel, selected && styles.categoryLabelSelected]}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Featured meal — the one subtle 3D-tilt card on this screen */}
      {browsing && (
        <TiltCard>
          <Pressable onPress={() => openFood(featured)} style={styles.featured}>
            <View style={[styles.featuredVisual, { backgroundColor: toneFor(featured.id) }]}>
              <Text style={styles.featuredEmoji}>{featured.emoji}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Rekomendasi</Text>
              </View>
            </View>
            <View style={styles.featuredBody}>
              <Text style={styles.featuredName}>{featured.name}</Text>
              <Text style={styles.featuredMeta}>{featured.description}</Text>
              <View style={styles.featuredStats}>
                <Text style={styles.statAccent}>🔥 {featured.nutrients.calories} kkal</Text>
                <Text style={styles.statMuted}>
                  Protein {formatAmount(featured.nutrients.protein)}g ·{' '}
                  {formatIDR(featured.defaultCostIDR)}
                </Text>
                <View style={styles.plusBtn}>
                  <Text style={styles.plusText}>＋</Text>
                </View>
              </View>
            </View>
          </Pressable>
        </TiltCard>
      )}

      {/* Results */}
      <View>
        <SectionTitle
          right={
            <Pressable onPress={cycleSort} hitSlop={8}>
              <Text style={styles.seeAll}>Urutkan: {SORT_LABEL[sort]} ▾</Text>
            </Pressable>
          }>
          {browsing
            ? 'Semua makanan'
            : category !== 'semua'
              ? (activeCategory?.label ?? 'Hasil')
              : 'Hasil pencarian'}
        </SectionTitle>
        <Text style={styles.resultCount}>{results.length} makanan</Text>

        {results.length === 0 ? (
          <EmptyState
            emoji="🔍"
            title="Tidak ada hasil"
            body="Coba kata kunci lain, atau buat makanan kustom di bawah."
          />
        ) : (
          <View style={styles.grid}>
            {results.map((food) => (
              <Pressable
                key={food.id}
                style={({ pressed }) => [styles.gridCard, pressed && styles.pressed]}
                onPress={() => openFood(food)}>
                <View style={[styles.gridVisual, { backgroundColor: toneFor(food.id) }]}>
                  <Text style={styles.gridEmoji}>{food.emoji}</Text>
                  <View style={styles.kcalBadge}>
                    <Text style={styles.kcalBadgeText}>🔥 {food.nutrients.calories}</Text>
                  </View>
                </View>
                <View style={styles.gridBody}>
                  <Text style={styles.gridName} numberOfLines={2}>
                    {food.name}
                  </Text>
                  <Text style={styles.gridMeta}>
                    Protein {formatAmount(food.nutrients.protein)}g · {food.serving}
                  </Text>
                  <View style={styles.gridFooter}>
                    <Text style={styles.gridPrice}>{formatIDR(food.defaultCostIDR)}</Text>
                    <View style={styles.plusBtn}>
                      <Text style={styles.plusText}>＋</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Custom meal stays reachable */}
      <Pressable
        style={({ pressed }) => [styles.customCta, pressed && styles.pressed]}
        onPress={() => router.push({ pathname: '/meal-form', params: { mode: 'custom' } })}>
        <Text style={styles.customTitle}>Tidak menemukan makananmu?</Text>
        <Text style={styles.customBody}>Buat makanan kustom dengan nilai gizimu sendiri →</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    ...cardShadow,
  },
  searchBoxFocused: { borderColor: colors.accent },
  searchIcon: { fontSize: 15 },
  searchInput: { flex: 1, fontSize: 14.5, color: colors.ink, padding: 0 },
  clearIcon: { fontSize: 14, color: colors.muted, fontWeight: '700' },
  quickBlock: { gap: spacing.sm },
  quickLabel: { fontSize: 10.5, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  suggestBox: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.xs,
    ...cardShadow,
  },
  suggestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  suggestEmoji: { fontSize: 18 },
  suggestName: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.ink },
  suggestKcal: { fontSize: 12, fontWeight: '800', color: colors.accentDark },
  seeAll: { fontSize: 12.5, fontWeight: '800', color: colors.accentDark },
  categoryRow: { gap: spacing.lg, paddingTop: spacing.md, paddingRight: spacing.sm },
  categoryItem: { alignItems: 'center', gap: 6, width: 64 },
  categoryCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  categoryCircleSelected: { borderColor: colors.accent, backgroundColor: colors.accent },
  categoryEmoji: { fontSize: 24 },
  categoryLabel: { fontSize: 11, fontWeight: '700', color: colors.muted, textAlign: 'center' },
  categoryLabelSelected: { color: colors.accentDark },
  featured: { gap: spacing.lg },
  featuredVisual: {
    height: 150,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredEmoji: { fontSize: 72 },
  badge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 11, fontWeight: '800', color: colors.onAccent },
  featuredBody: { gap: 4 },
  featuredName: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.4 },
  featuredMeta: { fontSize: 13, color: colors.muted },
  featuredStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  statAccent: { fontSize: 14, fontWeight: '800', color: colors.accentDark },
  statMuted: { flex: 1, fontSize: 12.5, fontWeight: '600', color: colors.muted },
  plusBtn: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...accentGlow,
  },
  plusText: { fontSize: 16, fontWeight: '800', color: colors.onAccent, lineHeight: 19 },
  resultCount: { fontSize: 12.5, color: colors.muted, marginTop: 2, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  gridCard: {
    width: '48.5%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...cardShadow,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  gridVisual: { height: 96, alignItems: 'center', justifyContent: 'center' },
  gridEmoji: { fontSize: 44 },
  kcalBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  kcalBadgeText: { fontSize: 11, fontWeight: '800', color: colors.accentDark },
  gridBody: { padding: spacing.md, gap: 3 },
  gridName: { fontSize: 14.5, fontWeight: '800', color: colors.ink, minHeight: 36 },
  gridMeta: { fontSize: 11.5, color: colors.muted, fontWeight: '600' },
  gridFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  gridPrice: { fontSize: 13, fontWeight: '800', color: colors.ink },
  customCta: {
    backgroundColor: colors.black,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: 3,
  },
  customTitle: { fontSize: 16, fontWeight: '800', color: colors.onBlack },
  customBody: { fontSize: 13, color: colors.accent, fontWeight: '700' },
});
