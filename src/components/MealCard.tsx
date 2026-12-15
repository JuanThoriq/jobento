import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { cardShadow, colors, radius, spacing } from '@/theme';
import type { Meal } from '@/types';
import { formatAmount, formatIDR } from '@/utils/nutrition';

const TYPE_LABEL: Record<Meal['mealType'], string> = {
  breakfast: 'Sarapan',
  lunch: 'Makan Siang',
  dinner: 'Makan Malam',
  snack: 'Camilan',
};

/** One meal row. Tap to edit (the parent decides what onPress does). */
export function MealCard({
  meal,
  index = 0,
  onPress,
}: {
  meal: Meal;
  index?: number;
  onPress?: () => void;
}) {
  const n = meal.nutrients;
  return (
    <Animated.View entering={FadeInDown.delay(index * 50).springify().damping(16)}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        <View style={styles.emojiBox}>
          <Text style={styles.emoji}>{meal.emoji}</Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={1}>
            {meal.name}
            {meal.portion !== 1 ? `  ×${meal.portion}` : ''}
          </Text>
          <Text style={styles.meta}>
            {TYPE_LABEL[meal.mealType]} · {meal.time}
            {meal.rating ? ` · ${'★'.repeat(meal.rating)}` : ''}
            {meal.costIDR > 0 ? ` · ${formatIDR(meal.costIDR)}` : ''}
          </Text>
          <Text style={styles.macros}>
            <Text style={{ color: colors.black }}>● </Text>Protein {formatAmount(n.protein)}g{'  '}
            <Text style={{ color: colors.accent }}>● </Text>Karbo {formatAmount(n.carbs)}g{'  '}
            <Text style={{ color: colors.blue }}>● </Text>Lemak {formatAmount(n.fat)}g
          </Text>
        </View>
        <View style={styles.kcalBox}>
          <Text style={styles.kcal}>{Math.round(n.calories)}</Text>
          <Text style={styles.kcalUnit}>kkal</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...cardShadow,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  emojiBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  body: { flex: 1, gap: 2 },
  name: { fontSize: 15.5, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  macros: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  kcalBox: { alignItems: 'flex-end' },
  kcal: { fontSize: 20, fontWeight: '800', color: colors.accentDark, letterSpacing: -0.4 },
  kcalUnit: { fontSize: 10, color: colors.muted, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
});
