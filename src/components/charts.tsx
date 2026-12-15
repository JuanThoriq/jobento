import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

/**
 * Tiny bar chart built from plain Views — no chart library needed.
 * Learning note: a chart is just data mapped to heights. Libraries add
 * axes/tooltips, but this covers the core idea in ~30 lines.
 */
export function BarChart({
  data,
  goal,
  height = 120,
}: {
  data: { label: string; value: number }[];
  goal?: number;
  height?: number;
}) {
  const max = Math.max(goal ?? 0, ...data.map((d) => d.value), 1) * 1.1;
  return (
    <View>
      <View style={[styles.chart, { height }]}>
        {goal ? (
          <View style={[styles.goalLine, { bottom: (goal / max) * height }]} />
        ) : null}
        {data.map((d, i) => (
          <View key={`${d.label}-${i}`} style={styles.barWrap}>
            <View
              style={[
                styles.bar,
                {
                  height: Math.max(3, (d.value / max) * height),
                  backgroundColor:
                    goal && d.value > goal ? colors.pink : colors.accent,
                  opacity: d.value === 0 ? 0.25 : 1,
                },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.labels}>
        {data.map((d, i) => (
          <Text key={`${d.label}-${i}`} style={styles.label}>
            {d.label}
          </Text>
        ))}
      </View>
      {goal ? <Text style={styles.caption}>Garis putus-putus = target harian ({goal} kkal)</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, position: 'relative' },
  barWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '100%', maxWidth: 22, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.black,
    zIndex: 1,
  },
  labels: { flexDirection: 'row', gap: 4, marginTop: spacing.xs },
  label: { flex: 1, textAlign: 'center', fontSize: 10, color: colors.muted, fontWeight: '700' },
  caption: { marginTop: spacing.sm, fontSize: 11, color: colors.muted },
});
