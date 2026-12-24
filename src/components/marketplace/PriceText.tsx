import { Text } from 'react-native';

import { formatPesewas, formatPrice } from '@/lib/format';
import { useTheme } from '@/lib/themeMode';

export function PriceText({ amount, pesewas }: { amount?: number; pesewas?: number }) {
  const { typography } = useTheme();
  const text = pesewas != null ? formatPesewas(pesewas) : formatPrice(amount ?? 0);
  return <Text style={typography.price}>{text}</Text>;
}
