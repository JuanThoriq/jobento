import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Reanimated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { targetFor } from '@/data/nutrients';
import { cardShadow, colors, radius, spacing } from '@/theme';
import type { Goals, NutrientMeta } from '@/types';
import { formatAmount, percentDV } from '@/utils/nutrition';

/** Screen wrapper: safe area + scroll + staggered entrance animation. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Animated bento compartment. `index` staggers the entrance. */
export function BentoCard({
  children,
  index = 0,
  style,
}: {
  children: ReactNode;
  index?: number;
  style?: ViewStyle;
}) {
  return (
    <Reanimated.View
      entering={FadeInDown.delay(index * 70).springify().damping(16)}
      style={[styles.card, style]}>
      {children}
    </Reanimated.View>
  );
}

export function SectionTitle({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Animated progress ring (calories). Uses React Native's Animated API with
 * an SVG circle: strokeDashoffset controls how much of the ring is drawn.
 */
export function ProgressRing({
  progress,
  size = 150,
  stroke = 14,
  color = colors.accent,
  trackColor = colors.cardWarm,
  children,
}: {
  progress: number; // 0..1+
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const animated = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(animated, {
      toValue: Math.min(1, Math.max(0, progress)),
      useNativeDriver: false, // SVG props can't use the native driver
      friction: 7,
      tension: 40,
    }).start();
  }, [progress, animated]);

  const dashOffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });
  const AnimatedCircle = Animated.createAnimatedComponent(Circle);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={dashOffset}
        />
      </Svg>
      {children}
    </View>
  );
}

/**
 * Functional colour per nutrient (sandow-style): protein black, carbs
 * orange, fat blue, fiber green, vitamins green, minerals blue.
 * Limits fill amber and turn red over 100%.
 */
const NUTRIENT_COLORS: Partial<Record<string, string>> = {
  calories: colors.accent,
  protein: colors.black,
  carbs: colors.accent,
  fat: colors.blue,
  fiber: colors.green,
};

/**
 * One nutrient row with a %AKG bar and a colour dot.
 */
export function NutrientBar({
  meta,
  value,
  goals,
}: {
  meta: NutrientMeta;
  value: number;
  goals: Goals;
}) {
  const pct = percentDV(meta.key, value, goals);
  const over = meta.kind === 'limit' && pct > 100;
  const barColor = over
    ? colors.danger
    : meta.kind === 'limit'
      ? colors.amber
      : (NUTRIENT_COLORS[meta.key] ??
        (meta.group === 'Vitamins' ? colors.green : colors.blue));
  const width = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(width, {
      toValue: Math.min(100, pct),
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, [pct, width]);

  return (
    <View style={styles.nutrientRow}>
      <View style={styles.nutrientLabels}>
        <Text style={styles.nutrientLabel}>
          <Text style={{ color: barColor }}>● </Text>
          {meta.label}
          {meta.kind === 'limit' ? '  (batas)' : ''}
        </Text>
        <Text style={[styles.nutrientValue, over && { color: colors.danger }]}>
          {formatAmount(value)} / {formatAmount(targetFor(meta.key, goals))} {meta.unit} ·{' '}
          {Math.round(pct)}% AKG
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: barColor,
              width: width.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
            },
          ]}
        />
      </View>
    </View>
  );
}

/** Pastel macro tiles with colour dot + mini bar (Hari Ini summary). */
export function MacroTiles({
  items,
}: {
  items: { label: string; value: number; target: number; color: string; soft: string }[];
}) {
  return (
    <View style={styles.macroRow}>
      {items.map((item) => {
        const pct = item.target > 0 ? Math.min(100, (item.value / item.target) * 100) : 0;
        return (
          <View key={item.label} style={[styles.macroTile, { backgroundColor: item.soft }]}>
            <Text style={styles.macroLabel}>
              <Text style={{ color: item.color }}>● </Text>
              {item.label}
            </Text>
            <Text style={styles.macroValue}>
              {formatAmount(item.value)}
              <Text style={styles.macroUnit}>g</Text>
            </Text>
            <Text style={styles.macroTarget}>dari {formatAmount(item.target)}g</Text>
            <View style={styles.macroTrack}>
              <View
                style={[styles.macroFill, { backgroundColor: item.color, width: `${pct}%` }]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function EmptyState({ emoji, title, body }: { emoji: string; title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>{emoji}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.xl },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...cardShadow,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  chipTextSelected: { color: colors.onAccent },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  nutrientRow: { gap: 5, paddingVertical: 7 },
  nutrientLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  nutrientLabel: { fontSize: 13, fontWeight: '600', color: colors.ink },
  nutrientValue: { fontSize: 12, color: colors.muted, fontWeight: '700' },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.cardWarm, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  macroRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  macroTile: {
    width: '48.5%',
    flexGrow: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  macroLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  macroValue: { fontSize: 26, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  macroUnit: { fontSize: 13, fontWeight: '700', color: colors.muted },
  macroTarget: { fontSize: 11, fontWeight: '600', color: colors.muted },
  macroTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(20,20,22,0.08)',
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  macroFill: { height: '100%', borderRadius: radius.pill },
  empty: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.xs },
  emptyEmoji: { fontSize: 28 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  emptyBody: { fontSize: 13, color: colors.muted, textAlign: 'center' },
});
