import { Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

type StatTileProps = {
  value: string;
  label: string;
};

export function StatTile({ value, label }: StatTileProps) {
  const { typography } = useTheme();
  return (
    <View accessibilityLabel={`${value} ${label}`} style={{ alignItems: 'center', gap: spacing.xxs }}>
      <Text style={typography.h1}>{value}</Text>
      <Text style={typography.caption}>{label}</Text>
    </View>
  );
}
