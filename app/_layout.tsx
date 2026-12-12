import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageGate } from '@/components/LanguageGate';
import { UnlockGate } from '@/components/UnlockGate';
import { useApp } from '@/store/app';
import { colors } from '@/theme/theme';
// Registers the notification handler early so reminders show while the app is open.
import '@/utils/reminders';

// Keep the splash visible until settings are loaded, so the first screen
// never flashes Gujarati and then switches language.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const load = useApp((s) => s.load);
  const ready = useApp((s) => s.ready);
  const onboarded = useApp((s) => s.onboarded);
  const locked = useApp((s) => s.locked);
  const pinEnabled = useApp((s) => s.pinEnabled);

  useEffect(() => {
    load()
      .catch(() => {
        // A broken settings read must not trap the user on the splash screen.
      })
      .finally(() => {
        SplashScreen.hideAsync().catch(() => {});
      });
  }, [load]);

  // Re-lock when the vendor comes back to the app (e.g. after sending a bill).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const app = useApp.getState();
      if (state === 'active' && app.pinEnabled && app.onboarded) app.lock();
    });
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'slide_from_right',
          }}
        />
        {ready && !onboarded ? <LanguageGate /> : null}
        {ready && onboarded && pinEnabled && locked ? <UnlockGate /> : null}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
});
