import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { detailFractionDigits, icon, spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

export type OptionalMetaProps = {
  rating?: number;
  reviewCount?: number;
  distanceKm?: number;
  wished?: boolean;
  onToggleWishlist?: () => void;
};

export function OptionalMeta({
  rating,
  reviewCount,
  distanceKm,
  wished = false,
  onToggleWishlist,
}: OptionalMetaProps) {
  const { typography } = useTheme();
  if (rating == null && reviewCount == null && distanceKm == null && !onToggleWishlist) return null;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
      {rating != null ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
          <Icon filled name="star" size={icon.sm} color="star" />
          <Text style={typography.caption}>{rating.toFixed(detailFractionDigits)}</Text>
        </View>
      ) : null}
      {reviewCount != null ? (
        <Text style={typography.caption}>{reviewCount === 1 ? '1 review' : `${reviewCount} reviews`}</Text>
      ) : null}
      {distanceKm != null ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
          <Icon name="map-pin" size={icon.sm} color="lilacInk" />
          <Text style={typography.caption}>{distanceKm.toFixed(detailFractionDigits)} km</Text>
        </View>
      ) : null}
      {onToggleWishlist ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          onPress={onToggleWishlist}
          hitSlop={spacing.xs}
        >
          <Icon name="heart" size={icon.sm} color={wished ? 'primaryInk' : 'textMuted'} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function productCountLabel(count: number): string {
  return count === 1 ? '1 product' : `${count} products`;
}
