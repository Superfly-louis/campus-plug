import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';

import { ErrorBoundary } from '@/components/AppErrorBoundary';
import { BrandSplash, LaunchSplash } from '@/components/LaunchSplash';
import { Button } from '@/components/ui/Button';
import { InlineError } from '@/components/ui/InlineError';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Screen } from '@/components/ui/Screen';
import { layout, query, spacing, themes } from '@/constants/theme';
import { useAppFonts } from '@/hooks/useAppFonts';
import { AuthProvider, useAuth } from '@/lib/auth';
import { entryPath } from '@/lib/entry';
import { PresenceProvider } from '@/lib/presence';
import { ThemeModeProvider, useTheme, useThemeMode } from '@/lib/themeMode';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 220, fade: true });
void SystemUI.setBackgroundColorAsync(themes.dark.colors.background);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: query.staleTimeMs,
      retry: query.retry,
    },
  },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();
  const fontsReady = fontsLoaded || fontError != null;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    return focusManager.setEventListener((handleFocus) => {
      const subscription = AppState.addEventListener('change', (state) => {
        handleFocus(state === 'active');
      });
      return () => subscription.remove();
    });
  }, []);

  const app = isSupabaseConfigured ? (
    <AuthProvider>
      <PresenceProvider>
        <RootNavigator fontsReady={fontsReady} />
      </PresenceProvider>
    </AuthProvider>
  ) : (
    <SetupRequired fontsReady={fontsReady} />
  );

  return (
    <ErrorBoundary>
      <ThemeModeProvider>
        <QueryClientProvider client={queryClient}>{app}</QueryClientProvider>
      </ThemeModeProvider>
    </ErrorBoundary>
  );
}

function ThemeStatus() {
  const { mode } = useThemeMode();
  return <StatusBar style={mode === 'light' ? 'dark' : 'light'} />;
}

function SetupRequired({ fontsReady }: { fontsReady: boolean }) {
  const { colors, typography } = useTheme();
  useEffect(() => {
    if (fontsReady) void SplashScreen.hideAsync();
  }, [fontsReady]);

  if (!fontsReady) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemeStatus />
      <Screen>
        <Text style={typography.h1}>Connect Supabase</Text>
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Copy .env.example to .env. Add the project URL and anon key from the Supabase dashboard
          under Project Settings, then API. Restart Expo after saving the file.
        </Text>
      </Screen>
    </View>
  );
}

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { colors, typography } = useTheme();
  const { ready, session, profile, profileError, linkError, clearLinkError, recovery, refreshProfile, signOut } =
    useAuth();
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);

  if (!fontsReady || !ready) return null;

  const entry = entryPath({
    signedIn: Boolean(session),
    recovery,
  });
  const profilePending = Boolean(session) && !profile && profileError == null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        accessibilityElementsHidden={!introDone || profilePending}
        importantForAccessibility={introDone && !profilePending ? 'auto' : 'no-hide-descendants'}
        style={{ flex: 1 }}
      >
        {profilePending ? (
          <BrandSplash />
        ) : session && !profile ? (
          <View style={{ flex: 1, backgroundColor: colors.background }}>
            <ThemeStatus />
            <OfflineBanner />
            <Screen>
              <Text style={typography.h1}>Profile unavailable</Text>
              <InlineError message={profileError ?? 'Your profile could not be loaded. Try again.'} />
              <Button label="Try again" onPress={() => void refreshProfile()} />
              <Button label="Sign out" onPress={() => void signOut()} variant="ghost" />
            </Screen>
          </View>
        ) : (
          <View style={{ flex: 1, backgroundColor: colors.background }}>
            <ThemeStatus />
            <OfflineBanner />
            {linkError ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss"
                onPress={clearLinkError}
                style={{ paddingHorizontal: layout.screenPadding, paddingVertical: spacing.sm }}
              >
                <InlineError message={linkError} />
              </Pressable>
            ) : null}
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
              <Stack.Protected guard={!session && !recovery} redirectTo={entry}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
              <Stack.Protected guard={!session || recovery} redirectTo={entry}>
                <Stack.Screen name="reset-password" />
              </Stack.Protected>
              <Stack.Protected guard={Boolean(session) && !recovery} redirectTo={entry}>
                <Stack.Screen name="(tabs)" />
              </Stack.Protected>
              <Stack.Screen name="+not-found" />
            </Stack>
          </View>
        )}
      </View>
      {introDone ? null : <LaunchSplash onFinish={finishIntro} />}
    </View>
  );
}
