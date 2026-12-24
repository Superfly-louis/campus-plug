import { Stack } from 'expo-router';

import { useTheme } from '@/lib/themeMode';

export const unstable_settings = {
  initialRouteName: '(main)',
};

export default function TabStack() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
