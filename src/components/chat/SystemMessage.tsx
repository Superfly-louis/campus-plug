import { Text, View } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

export function SystemMessage({ body }: { body: string }) {
  const { colors, typography } = useTheme();
  return (
    <View style={{ alignItems: 'center' }}>
      <View
        style={{
          maxWidth: '90%',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          borderRadius: radius.pill,
          backgroundColor: colors.surfaceAlt,
        }}
      >
        <Text style={[typography.caption, { textAlign: 'center' }]}>{body}</Text>
      </View>
    </View>
  );
}

export function DateSeparator({ label }: { label: string }) {
  const { typography } = useTheme();
  return (
    <Text accessibilityRole="header" style={[typography.caption, { textAlign: 'center' }]}>
      {label}
    </Text>
  );
}
