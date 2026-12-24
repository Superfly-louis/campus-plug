import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { icon, spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

type InlineErrorProps = {
  message: string;
  tone?: 'dark' | 'paper';
};

export function InlineError({ message, tone = 'dark' }: InlineErrorProps) {
  const { colors, typography } = useTheme();
  const color = tone === 'paper' ? 'inkDanger' : 'dangerInk';
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <Icon name="x" size={icon.sm} color={color} />
      <Text style={[typography.bodySmall, { color: colors[color], flex: 1 }]}>{message}</Text>
    </View>
  );
}
