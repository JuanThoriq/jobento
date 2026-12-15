import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { cardShadow, colors, radius, spacing } from '@/theme';

/**
 * The hero card with a subtle 3D tilt.
 *
 * GSAP is a web library, so on native we use React Native Reanimated — the
 * standard animation library for React Native. It runs animations on the UI
 * thread, so they stay smooth even while JS is busy.
 *
 * The 3D feel comes from `perspective` in the transform plus small
 * rotateX / rotateY springs on press or hover. Kept deliberately quiet:
 * a flat white surface with a soft shadow, no floating decorations.
 */
export function TiltCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const rotateX = useSharedValue(0);
  const rotateY = useSharedValue(0);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { rotateX: `${rotateX.value}deg` },
      { rotateY: `${rotateY.value}deg` },
    ],
  }));

  const tilt = (x: number, y: number) => {
    rotateX.value = withSpring(x, { damping: 16, stiffness: 160 });
    rotateY.value = withSpring(y, { damping: 16, stiffness: 160 });
  };

  return (
    <Pressable
      onPressIn={() => tilt(3, -4)}
      onPressOut={() => tilt(0, 0)}
      // Hover works on web/desktop preview; harmless on native.
      onHoverIn={() => tilt(2, -3)}
      onHoverOut={() => tilt(0, 0)}>
      <Animated.View style={[styles.card, style, cardStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...cardShadow,
  },
});
