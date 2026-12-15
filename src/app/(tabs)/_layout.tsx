import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { accentGlow, colors } from '@/theme';

/**
 * Bottom tab bar: Hari Ini · Bulan · Jelajahi · Nutrisi · Pengaturan.
 * White bar with hairline border; Jelajahi sits in the middle as a raised
 * orange squircle (the add-meal flow starts there, like the reference's
 * raised add button) without changing the 5-tab navigation.
 */
function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <View style={[styles.iconWrap, focused && styles.iconWrapFocused]}>
      <Text style={[styles.icon, !focused && styles.iconDim]}>{emoji}</Text>
    </View>
  );
}

function AddIcon({ focused }: { focused: boolean }) {
  return (
    <View style={[styles.addSquircle, focused && styles.addSquircleFocused]}>
      <Text style={styles.addPlus}>＋</Text>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: colors.accentDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 74,
          paddingTop: 8,
          paddingBottom: 10,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Hari Ini',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🍱" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="month"
        options={{
          title: 'Bulan',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🗓️" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Jelajahi',
          tabBarIcon: ({ focused }) => <AddIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="nutrients"
        options={{
          title: 'Nutrisi',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🥗" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Pengaturan',
          tabBarIcon: ({ focused }) => <TabIcon emoji="⚙️" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: { paddingHorizontal: 14, paddingVertical: 3, borderRadius: 999 },
  iconWrapFocused: { backgroundColor: colors.accentSoft },
  icon: { fontSize: 19 },
  iconDim: { opacity: 0.45 },
  addSquircle: {
    width: 54,
    height: 54,
    borderRadius: 19,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderWidth: 3,
    borderColor: colors.card,
    ...accentGlow,
  },
  addSquircleFocused: { backgroundColor: colors.accentDark },
  addPlus: { fontSize: 26, fontWeight: '800', color: colors.onAccent, lineHeight: 30 },
});
