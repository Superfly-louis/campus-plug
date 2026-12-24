import { Stack } from 'expo-router';

import { useTheme } from '@/lib/themeMode';

export default function VendorLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
