import { Text, View } from 'react-native';

import { VendorCard } from '@/components/marketplace/VendorCard';
import { FEATURED_VENDOR_ID } from '@/constants/config';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

type FeaturedCardProps = {
  id: string;
  name: string;
  categoryLabel?: string | null;
  description?: string | null;
  productCount: number;
  verified?: boolean;
  rating?: number;
  reviewCount?: number;
  coverUrl?: string | null;
  logoUrl?: string | null;
  onPress: () => void;
};

export function FeaturedCard({ id, ...vendor }: FeaturedCardProps) {
  const { typography } = useTheme();
  if (!FEATURED_VENDOR_ID || id !== FEATURED_VENDOR_ID) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={typography.eyebrow}>Featured Vendor</Text>
      <VendorCard {...vendor} description={vendor.description} fill variant="explore" verified={vendor.verified} />
    </View>
  );
}
