import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BentoCard, Chip, NutrientBar, Screen, SectionTitle } from '@/components/ui';
import { NUTRIENT_META } from '@/data/nutrients';
import { useStore } from '@/hooks/useStore';
import { cardShadow, colors, radius, spacing } from '@/theme';
import type { NutrientGroup } from '@/types';
import { addDaysISO, prettyDate, todayISO } from '@/utils/date';
import { dayInsights, mealsOn, microCoverage, sumNutrients } from '@/utils/nutrition';

const GROUPS: { id: NutrientGroup; title: string; blurb: string }[] = [
  { id: 'Macros', title: 'Makro', blurb: 'Energi dan zat gizi utama.' },
  { id: 'Vitamins', title: 'Vitamin', blurb: 'Usahakan mendekati 100% AKG dalam sehari.' },
  { id: 'Minerals', title: 'Mineral', blurb: 'Usahakan mendekati 100% AKG dalam sehari.' },
  { id: 'Limits', title: 'Batas harian', blurb: 'Semakin rendah semakin baik; batang jadi merah jika lewat 100%.' },
];

/**
 * Nutrients tab: full macro + micro breakdown for one day.
 * Targets are FDA Daily Values (%DV) with AKG-based default goals —
 * reference values, not personal medical advice.
 */
export default function NutrientsScreen() {
  const { state } = useStore();
  const today = todayISO();
  const [date, setDate] = useState(today);

  const totals = useMemo(
    () => sumNutrients(mealsOn(state.meals, date)),
    [state.meals, date],
  );
  const insights = dayInsights(totals, state.goals);
  const coverage = microCoverage(totals, state.goals);

  return (
    <Screen>
      <Text style={styles.title}>Nutrisi</Text>

      <View style={styles.dateRow}>
        <Pressable style={styles.navBtn} onPress={() => setDate(addDaysISO(date, -1))}>
          <Text style={styles.navText}>‹</Text>
        </Pressable>
        <View style={styles.dateCenter}>
          <Text style={styles.dateText}>{date === today ? 'Hari ini' : prettyDate(date)}</Text>
          <Text style={styles.coverage}>Mikronutrien {coverage}% AKG</Text>
        </View>
        <Pressable
          style={[styles.navBtn, date >= today && styles.navDisabled]}
          disabled={date >= today}
          onPress={() => setDate(addDaysISO(date, 1))}>
          <Text style={styles.navText}>›</Text>
        </Pressable>
      </View>
      {date !== today && (
        <View style={styles.chipRow}>
          <Chip label="Ke hari ini" onPress={() => setDate(today)} />
        </View>
      )}

      <BentoCard index={0}>
        <SectionTitle>Catatan</SectionTitle>
        {insights.map((insight) => (
          <Text
            key={insight.id}
            style={[
              styles.insight,
              insight.tone === 'warn' && styles.insightWarn,
              insight.tone === 'good' && styles.insightGood,
            ]}>
            {insight.tone === 'warn' ? '• ' : ''}
            {insight.text}
          </Text>
        ))}
      </BentoCard>

      {GROUPS.map((group, gi) => (
        <BentoCard key={group.id} index={gi + 1}>
          <SectionTitle>{group.title}</SectionTitle>
          <Text style={styles.blurb}>{group.blurb}</Text>
          {NUTRIENT_META.filter((m) => m.group === group.id).map((meta) => (
            <NutrientBar key={meta.key} meta={meta} value={totals[meta.key]} goals={state.goals} />
          ))}
        </BentoCard>
      ))}

      <Text style={styles.footnote}>
        Nilai acuan: FDA Daily Values; target kalori/protein awal dari AKG Indonesia 2019
        (±2.100 kkal, 57 g protein). Persentase dihitung terhadap nilai acuan harian tersebut.
        Nilai makanan adalah perkiraan. Ini informasi gizi umum, bukan saran medis pribadi —
        konsultasikan ke dokter atau ahli gizi untuk panduan personal.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateCenter: { alignItems: 'center', gap: 2 },
  dateText: { fontSize: 16, fontWeight: '800', color: colors.ink },
  coverage: { fontSize: 12.5, fontWeight: '800', color: colors.green },
  navBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  navDisabled: { opacity: 0.35 },
  navText: { fontSize: 20, fontWeight: '800', color: colors.ink },
  chipRow: { flexDirection: 'row' },
  insight: {
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
    backgroundColor: colors.cardWarm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  insightWarn: { color: colors.danger, fontWeight: '700', backgroundColor: colors.dangerSoft },
  insightGood: { color: colors.green, fontWeight: '700', backgroundColor: colors.greenSoft },
  blurb: { fontSize: 12, color: colors.muted, marginBottom: spacing.xs },
  footnote: { fontSize: 11.5, color: colors.muted, lineHeight: 16, paddingHorizontal: spacing.xs },
});
