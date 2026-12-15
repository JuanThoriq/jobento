import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BarChart } from '@/components/charts';
import { MealCard } from '@/components/MealCard';
import { BentoCard, Chip, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { useStore } from '@/hooks/useStore';
import { colors, radius, spacing } from '@/theme';
import type { MealType } from '@/types';
import { addDaysISO, monthGrid, monthLabel, prettyDate, todayISO } from '@/utils/date';
import {
  formatAmount,
  formatIDR,
  mealsOn,
  microCoverage,
  sumNutrients,
} from '@/utils/nutrition';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const FILTERS: { id: MealType | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'breakfast', label: 'Sarapan' },
  { id: 'lunch', label: 'Makan Siang' },
  { id: 'dinner', label: 'Makan Malam' },
  { id: 'snack', label: 'Camilan' },
];

/**
 * Month tab: heatmap calendar + selected-day detail + monthly insights.
 * State here is local (useState) because only this screen cares about it —
 * compare with global state in useStore.
 */
export default function MonthScreen() {
  const router = useRouter();
  const { state } = useStore();
  const today = todayISO();
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState(today);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MealType | 'all'>('all');

  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
  const monthMeals = useMemo(
    () => state.meals.filter((m) => m.date.startsWith(monthPrefix)),
    [state.meals, monthPrefix],
  );
  const kcalByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of monthMeals) map.set(m.date, (map.get(m.date) ?? 0) + m.nutrients.calories);
    return map;
  }, [monthMeals]);

  const selectedMeals = mealsOn(state.meals, selected);
  const selectedTotals = sumNutrients(selectedMeals);

  // Monthly insights
  const trackedDays = new Set(monthMeals.map((m) => m.date)).size;
  const monthTotals = sumNutrients(monthMeals);
  const totalSpend = monthMeals.reduce((acc, m) => acc + m.costIDR, 0);
  const avgCoverage =
    trackedDays === 0
      ? 0
      : Math.round(
          [...new Set(monthMeals.map((m) => m.date))].reduce(
            (acc, d) => acc + microCoverage(sumNutrients(mealsOn(monthMeals, d)), state.goals),
            0,
          ) / trackedDays,
        );
  const frequent = useMemo(() => {
    const counts = new Map<string, { name: string; emoji: string; count: number }>();
    for (const m of monthMeals) {
      const entry = counts.get(m.name) ?? { name: m.name, emoji: m.emoji, count: 0 };
      entry.count += 1;
      counts.set(m.name, entry);
    }
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 3);
  }, [monthMeals]);

  const last14 = Array.from({ length: 14 }, (_, i) => {
    const date = addDaysISO(today, i - 13);
    return {
      label: String(Number(date.slice(8, 10))),
      value: Math.round(sumNutrients(mealsOn(state.meals, date)).calories),
    };
  });

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return monthMeals
      .filter((m) => (filter === 'all' || m.mealType === filter))
      .filter((m) => !q || m.name.toLowerCase().includes(q))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
      .slice(0, 20);
  }, [monthMeals, query, filter]);

  const moveMonth = (delta: number) => {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const cellTone = (kcal: number | undefined) => {
    if (!kcal) return { bg: colors.cardWarm, fg: colors.muted };
    const ratio = kcal / state.goals.calories;
    if (ratio > 1.1) return { bg: colors.pink, fg: colors.onAccent }; // over goal
    if (ratio >= 0.75) return { bg: colors.accent, fg: colors.onAccent }; // on track
    return { bg: colors.accentSoft, fg: colors.ink }; // light day: pastel
  };

  return (
    <Screen>
      <Text style={styles.title}>Bulan</Text>

      <BentoCard index={0}>
        <View style={styles.monthHeader}>
          <Pressable style={styles.navBtn} onPress={() => moveMonth(-1)}>
            <Text style={styles.navText}>‹</Text>
          </Pressable>
          <Text style={styles.monthTitle}>{monthLabel(cursor.year, cursor.month)}</Text>
          <Pressable style={styles.navBtn} onPress={() => moveMonth(1)}>
            <Text style={styles.navText}>›</Text>
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map((d) => (
            <Text key={d} style={styles.weekday}>
              {d}
            </Text>
          ))}
        </View>

        {monthGrid(cursor.year, cursor.month).map((week, wi) => (
          <View key={wi} style={styles.weekRow}>
            {week.map((date, di) =>
              date ? (
                <Animated.View
                  key={date}
                  entering={FadeIn.delay((wi * 7 + di) * 18)}
                  style={styles.cellWrap}>
                  <Pressable
                    onPress={() => setSelected(date)}
                    style={[
                      styles.cell,
                      { backgroundColor: cellTone(kcalByDay.get(date)).bg },
                      date === selected && styles.cellSelected,
                      date === today && styles.cellToday,
                    ]}>
                    <Text
                      style={[styles.cellDay, { color: cellTone(kcalByDay.get(date)).fg }]}>
                      {Number(date.slice(8, 10))}
                    </Text>
                  </Pressable>
                </Animated.View>
              ) : (
                <View key={`blank-${wi}-${di}`} style={styles.cellWrap} />
              ),
            )}
          </View>
        ))}
        <Text style={styles.legend}>Oranye = sesuai target · pink = melebihi target · ketuk hari untuk detail</Text>
      </BentoCard>

      {/* Selected day */}
      <SectionTitle>{prettyDate(selected)}</SectionTitle>
      <BentoCard index={1}>
        <Text style={styles.daySummary}>
          {Math.round(selectedTotals.calories)} kkal · Protein {formatAmount(selectedTotals.protein)}g ·
          Karbo {formatAmount(selectedTotals.carbs)}g · Lemak {formatAmount(selectedTotals.fat)}g · Serat{' '}
          {formatAmount(selectedTotals.fiber)}g
        </Text>
        <Text style={styles.daySub}>
          Mikronutrien {microCoverage(selectedTotals, state.goals)}% AKG · Natrium{' '}
          {Math.round(selectedTotals.sodium)} mg · Pengeluaran{' '}
          {formatIDR(selectedMeals.reduce((a, m) => a + m.costIDR, 0))}
        </Text>
      </BentoCard>
      {selectedMeals.length === 0 ? (
        <BentoCard index={2}>
          <EmptyState emoji="🍽️" title="Tidak ada makanan" body="Belum ada catatan pada tanggal ini." />
        </BentoCard>
      ) : (
        selectedMeals.map((meal, i) => (
          <MealCard
            key={meal.id}
            meal={meal}
            index={i}
            onPress={() => router.push({ pathname: '/meal-form', params: { mealId: meal.id } })}
          />
        ))
      )}

      {/* Monthly insights */}
      <SectionTitle>Ringkasan bulan ini</SectionTitle>
      <BentoCard index={2}>
        <View style={styles.statsGrid}>
          <Stat label="Hari tercatat" value={String(trackedDays)} soft={colors.greenSoft} />
          <Stat
            label="Rata-rata kkal/hari"
            value={trackedDays ? String(Math.round(monthTotals.calories / trackedDays)) : '—'}
            soft={colors.accentSoft}
          />
          <Stat label="Rata-rata mikronutrien" value={`${avgCoverage}%`} soft={colors.blueSoft} />
          <Stat label="Total pengeluaran" value={formatIDR(totalSpend)} soft={colors.cardWarm} />
        </View>
        {frequent.length > 0 && (
          <Text style={styles.frequent}>
            Paling sering: {frequent.map((f) => `${f.emoji} ${f.name} ×${f.count}`).join('  ·  ')}
          </Text>
        )}
      </BentoCard>

      <BentoCard index={3}>
        <SectionTitle>14 hari terakhir (kkal)</SectionTitle>
        <BarChart data={last14} goal={state.goals.calories} />
      </BentoCard>

      {/* Search / filter within the month */}
      <SectionTitle>Cari di bulan ini</SectionTitle>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Cari makanan… mis. ayam"
        placeholderTextColor={colors.muted}
        style={styles.search}
      />
      <View style={styles.chipRow}>
        {FILTERS.map((f) => (
          <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />
        ))}
      </View>
      {searchResults.length === 0 ? (
        <BentoCard index={4}>
          <EmptyState emoji="🔍" title="Tidak ada hasil" body="Coba kata kunci atau jenis makanan lain." />
        </BentoCard>
      ) : (
        searchResults.map((meal, i) => (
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

function Stat({ label, value, soft }: { label: string; value: string; soft: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: soft }]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: colors.cardWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: { fontSize: 20, fontWeight: '800', color: colors.ink },
  weekRow: { flexDirection: 'row', gap: 4, marginTop: 4 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 10.5, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  cellWrap: { flex: 1 },
  cell: {
    aspectRatio: 0.92,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellSelected: { borderColor: colors.black, borderWidth: 2.5 },
  cellToday: { borderColor: colors.accentDark, borderWidth: 1.5 },
  cellDay: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  cellKcal: { fontSize: 9, fontWeight: '700', color: colors.muted },
  legend: { marginTop: spacing.md, fontSize: 11, color: colors.muted },
  daySummary: { fontSize: 15, fontWeight: '800', color: colors.ink, lineHeight: 21 },
  daySub: { fontSize: 12.5, color: colors.muted, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: { width: '48.5%', flexGrow: 1, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.4 },
  statLabel: { fontSize: 10.5, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.7 },
  frequent: { marginTop: spacing.md, fontSize: 12.5, color: colors.muted },
  search: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    fontSize: 14.5,
    color: colors.ink,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
