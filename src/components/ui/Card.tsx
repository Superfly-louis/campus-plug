import type { ReactNode } from 'react';
import { View } from 'react-native';

import { layout, radius, shadows, spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

type CardProps = {
  children: ReactNode;
  padded?: boolean;
};

export function Card({ children, padded = true }: CardProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: layout.borderWidth,
        borderColor: colors.border,
        borderRadius: radius.xl,
        padding: padded ? spacing.lg : 0,
        gap: padded ? spacing.md : 0,
        ...shadows.card,
      }}
    >
      {children}
    </View>
  );
}
