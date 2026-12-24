import { Pressable, Text, View } from 'react-native';

import { PriceText } from '@/components/marketplace/PriceText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { cardPaymentLabel, orderStatus } from '@/constants/orderStatus';
import { spacing } from '@/constants/theme';
import { useOrder } from '@/hooks/queries/useOrders';
import { useTheme } from '@/lib/themeMode';

type OrderMessageCardProps = {
  orderId: string | null;
  body: string;
  onPress: (orderId: string) => void;
};

export function OrderMessageCard({ orderId, body, onPress }: OrderMessageCardProps) {
  const { colors, typography } = useTheme();
  const order = useOrder(orderId ?? '');
  const detail = order.data;
  const first = detail?.items[0];
  const extra = detail ? Math.max(detail.items.length - 1, 0) : 0;
  const summary = first ? (extra > 0 ? `${first.title} + ${extra} more` : first.title) : body;
  const paymentLabel = detail ? cardPaymentLabel(detail.order.paymentMethod, detail.order.paymentStatus) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open order"
      disabled={!orderId || !detail}
      onPress={() => {
        if (orderId) onPress(orderId);
      }}
    >
      <Card>
        <Text style={typography.bodyMedium}>{summary}</Text>
        {order.isPending ? <Skeleton height={spacing.xl} width={spacing.huge * 2} rounded="pill" /> : null}
        {detail ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
            <PriceText amount={detail.order.totalAmount} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              {paymentLabel ? <Badge label={paymentLabel} /> : null}
              <StatusPill status={orderStatus[detail.order.status].pill} />
            </View>
          </View>
        ) : null}
        {order.isError || (order.isSuccess && !detail) ? (
          <Text style={[typography.caption, { color: colors.textMuted }]}>This order is no longer available.</Text>
        ) : null}
      </Card>
    </Pressable>
  );
}
