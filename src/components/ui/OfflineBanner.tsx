import { Text, View } from 'react-native';

import { layout, spacing } from '@/constants/theme';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useTheme } from '@/lib/themeMode';

export function OfflineBanner() {
  const { colors, typography } = useTheme();
  const { offline } = useNetworkStatus();

  if (!offline) return null;

  return (
    <View
      accessibilityRole="alert"
      style={{
        paddingHorizontal: layout.screenPadding,
        paddingVertical: spacing.sm,
        backgroundColor: colors.warning,
      }}
    >
      <Text style={[typography.bodySmall, { color: colors.textOnPrimary }]}>
        You are offline. Some actions will fail until the connection returns.
      </Text>
    </View>
  );
}
