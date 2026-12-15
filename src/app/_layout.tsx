import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StoreProvider } from '@/hooks/useStore';
import { colors } from '@/theme';

/**
 * Root layout — Expo Router renders this around every screen.
 * File-based routing: files in src/app/ become routes automatically.
 *   src/app/(tabs)/index.tsx  ->  "/"        (Today)
 *   src/app/(tabs)/explore.tsx -> "/explore" (Jelajahi)
 *   src/app/meal-form.tsx     ->  "/meal-form" (modal)
 * The (tabs) folder is a "route group": it organises files without
 * adding a segment to the URL.
 */
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider>
          <Head>
            <title>JoBento — Catatan Makan & Nutrisi</title>
            <meta
              name="description"
              content="Catat makanan per bulan dengan makro dan mikronutrien."
            />
          </Head>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
            }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="meal-form"
              options={{
                presentation: 'modal',
                headerShown: true,
                title: 'Detail Makanan',
                headerStyle: { backgroundColor: colors.bg },
                headerTintColor: colors.ink,
                headerShadowVisible: false,
              }}
            />
          </Stack>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
