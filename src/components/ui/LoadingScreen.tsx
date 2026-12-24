import { ActivityIndicator, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

type LoadingScreenProps = {
  label?: string;
};

export function LoadingScreen({ label = 'Loading' }: LoadingScreenProps) {
  const { colors, typography } = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}
    >
      <ActivityIndicator color={colors.primaryInk} size="large" />
      <Text style={[typography.body, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}
