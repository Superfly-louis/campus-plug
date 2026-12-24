import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { icon, layout, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'declined' | 'cancelled';

type StatusPillProps = {
  status: OrderStatus;
};

const labels: Record<OrderStatus, string> = {
  pending: 'Pending',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  declined: 'Declined',
  cancelled: 'Cancelled',
};

export function StatusPill({ status }: StatusPillProps) {
  const { colors, typography } = useTheme();
  const filled = status === 'pending' || status === 'preparing' || status === 'ready';
  const backgroundColor = status === 'pending' ? colors.warning : filled ? colors.violet : 'transparent';
  const borderColor =
    status === 'completed' ? colors.primaryInk : status === 'declined' || status === 'cancelled' ? colors.dangerInk : backgroundColor;
  const textColor =
    status === 'pending'
      ? colors.textOnPrimary
      : status === 'completed'
        ? colors.primaryInk
        : status === 'declined' || status === 'cancelled'
          ? colors.dangerInk
          : colors.paper;

  return (
    <View
      accessibilityLabel={labels[status]}
      style={{
        alignSelf: 'flex-start',
        minHeight: spacing.xxl,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.pill,
        borderWidth: layout.borderWidth,
        borderColor,
        backgroundColor,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xxs,
      }}
    >
      {status === 'completed' ? <Icon name="check" size={icon.sm} color="primaryInk" /> : null}
      <Text style={[typography.button, { color: textColor }]}>{labels[status]}</Text>
    </View>
  );
}
