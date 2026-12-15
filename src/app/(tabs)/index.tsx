import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { MealCard } from '@/components/MealCard';
import { TiltCard } from '@/components/TiltCard';
import { BentoCard, EmptyState, NutrientBar, ProgressRing, Screen, SectionTitle } from '@/components/ui';
import { META_BY_KEY } from '@/data/nutrients';
import { useStore } from '@/hooks/useStore';
import { colors, radius, spacing } from '@/theme';
import { prettyDate, todayISO } from '@/utils/date';
import {
  currentStreak,
  formatAmount,
  mealsOn,
  microCoverage,
  sumNutrients,
} from '@/utils/nutrition';

/**
 * Today tab — deliberately minimal: calories, macros, water, meals.
 * Detail (vitamins, minerals, limits) lives in the Nutrients tab.
 * Learning note: screens stay thin. Data comes from useStore(), maths from
 * src/utils, visuals from src/components. The screen only composes them.
 */
function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export default function TodayScreen() {
  const router = useRouter();
  const { ready, state, addWater } = useStore();
  const today = todayISO();

  const meals = useMemo(() => mealsOn(state.meals, today), [state.meals, today]);
  const totals = useMemo(() => sumNutrients(meals), [meals]);
  const goals = state.goals;
  const water = state.waterByDate[today] ?? 0;
  const streak = currentStreak(state.meals, today);
  const kcalLeft = Math.round(goals.calories - totals.calories);
  const coverage = microCoverage(totals, goals);

  if (!ready) {
    return (
      <Screen>
        <Text style={styles.loading}>Memuat…</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{greeting()}</Text>
          <Text style={styles.subtitle}>{prettyDate(today)}</Text>
        </View>
        {streak > 0 && (
          <View style={styles.streakChip}>
            <Text style={styles.streak}>🔥 {streak} hari</Text>
          </View>
        )}
      </View>

      {/* Hero: calorie ring in the subtly tilting card */}
      <TiltCard>
        <View style={styles.heroRow}>
          <ProgressRing progress={totals.calories / goals.calories} size={132} stroke={10}>
            <Text style={styles.heroKcal}>{Math.round(totals.calories)}</Text>
            <Text style={styles.heroKcalUnit}>dari {goals.calories} kkal</Text>
          </ProgressRing>
          <View style={styles.heroSide}>
            <Text style={styles.heroBig}>
              {kcalLeft >= 0 ? `Sisa ${kcalLeft} kkal` : `Lebih ${Math.abs(kcalLeft)} kkal`}
            </Text>
            <Text style={styles.heroSmall}>
              {meals.length} makanan tercatat hari ini
            </Text>
          </View>
        </View>
      </TiltCard>

      {/* Macros */}
      <BentoCard index={1}>
        <SectionTitle>Makro</SectionTitle>
        {(['protein', 'carbs', 'fat', 'fiber'] as const).map((key) => (
          <NutrientBar key={key} meta={META_BY_KEY[key]} value={totals[key]} goals={goals} />
        ))}
        <Pressable onPress={() => router.push('/nutrients')} style={styles.linkRow}>
          <Text style={styles.link}>
            Mikronutrien {coverage}% AKG · lihat detail →
          </Text>
        </Pressable>
      </BentoCard>

      {/* Water: one quiet row */}
      <BentoCard index={2}>
        <View style={styles.waterRow}>
          <View>
            <Text style={styles.waterTitle}>Air minum</Text>
            <Text style={styles.waterValue}>
              {formatAmount(water / 1000)} / {formatAmount(goals.waterMl / 1000)} L
            </Text>
          </View>
          <View style={styles.waterBtns}>
            <Pressable style={styles.waterBtn} onPress={() => addWater(today, -250)}>
              <Text style={styles.waterBtnText}>−250</Text>
            </Pressable>
            <Pressable
              style={[styles.waterBtn, styles.waterBtnPrimary]}
              onPress={() => addWater(today, 250)}>
              <Text style={[styles.waterBtnText, { color: colors.onAccent }]}>+250 ml</Text>
            </Pressable>
          </View>
        </View>
      </BentoCard>

      <Pressable
        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
        onPress={() => router.push('/explore')}>
        <Text style={styles.ctaText}>＋ Jelajahi makanan</Text>
      </Pressable>

      <SectionTitle>Makanan hari ini</SectionTitle>
      {meals.length === 0 ? (
        <BentoCard index={3}>
          <EmptyState
            emoji="🍽️"
            title="Belum ada catatan"
            body="Jelajahi makanan untuk menambah catatan pertamamu hari ini."
          />
        </BentoCard>
      ) : (
        meals.map((meal, i) => (
          <MealCard
            key={meal.id}
            meal={meal}
            index={i}
            onPress={() => router.push({ pathname: '/meal-form', params: { mealId: meal.id } })}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: 80 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 2 },
  streakChip: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  streak: { fontSize: 12.5, fontWeight: '800', color: colors.accent },
  cta: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  ctaPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  ctaText: { fontSize: 15, fontWeight: '800', color: colors.onAccent },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl },
  heroKcal: { fontSize: 28, fontWeight: '800', color: colors.ink },
  heroKcalUnit: { fontSize: 11, color: colors.muted },
  heroSide: { flex: 1, gap: 4 },
  heroBig: { fontSize: 18, fontWeight: '800', color: colors.ink },
  heroSmall: { fontSize: 13, color: colors.muted },
  linkRow: { marginTop: spacing.md },
  link: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  waterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  waterTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  waterValue: { fontSize: 13, color: colors.muted, marginTop: 2 },
  waterBtns: { flexDirection: 'row', gap: spacing.sm },
  waterBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.cardWarm,
  },
  waterBtnPrimary: { backgroundColor: colors.accent },
  waterBtnText: { fontWeight: '700', color: colors.ink, fontSize: 13 },
});
