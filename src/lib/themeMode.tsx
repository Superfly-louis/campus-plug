import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationBar } from 'expo-navigation-bar';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';
import * as SystemUI from 'expo-system-ui';

import { themes, type Theme, type ThemeMode } from '@/constants/theme';

const storageKey = 'campusplug.theme';

type ThemeModeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
};

const ThemeModeContext = createContext<ThemeModeContextValue>({
  mode: 'dark',
  setMode: () => undefined,
});

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'dark' || value === 'light';
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey)
      .then((value) => {
        if (!active || !isThemeMode(value) || value === 'dark') return;
        setModeState(value);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Native bars, keyboards, and the window switch in the same commit as the screens.
  useLayoutEffect(() => {
    if (Platform.OS === 'web') return;
    Appearance.setColorScheme(mode);
    void SystemUI.setBackgroundColorAsync(themes[mode].colors.background);
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void AsyncStorage.setItem(storageKey, next);
  }, []);

  return (
    <ThemeModeContext.Provider value={{ mode, setMode }}>
      {children}
      {Platform.OS === 'android' ? <NavigationBar style={mode === 'light' ? 'dark' : 'light'} /> : null}
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode(): ThemeModeContextValue {
  return useContext(ThemeModeContext);
}

/** Colours, type styles, and gradients for the current mode. */
export function useTheme(): Theme {
  return themes[useContext(ThemeModeContext).mode];
}
