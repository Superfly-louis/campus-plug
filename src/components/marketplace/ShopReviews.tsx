import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';

import { OptionalMeta } from '@/components/marketplace/OptionalMeta';
import { StarRating } from '@/components/orders/StarRating';
import { motion, radius, spacing } from '@/constants/theme';
import { useShopReviewSummaries, useShopReviews } from '@/hooks/queries/useReviews';
import { useTheme } from '@/lib/themeMode';

const reviewIntervalMs = 5000;

function reviewDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function ShopReviews({ vendorId }: { vendorId: string }) {
  const { colors, typography } = useTheme();
  const reviews = useShopReviews(vendorId);
  const summaries = useShopReviewSummaries();
  const rows = reviews.data ?? [];
  const summary = summaries.data?.[vendorId];
  const rating = summary && summary.reviewCount > 0 ? summary.rating : null;
  const reviewCount = summary && summary.reviewCount > 0 ? summary.reviewCount : null;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const dragging = useRef(false);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduceMotion(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion || rows.length < 2 || width <= 0) return undefined;
    const timer = setInterval(() => {
      if (dragging.current) return;
      const next = (index + 1) % rows.length;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    }, reviewIntervalMs);
    return () => clearInterval(timer);
  }, [index, reduceMotion, rows.length, width]);

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
        <Text style={typography.eyebrow}>Reviews</Text>
        {rating != null && reviewCount != null ? <OptionalMeta rating={rating} reviewCount={reviewCount} /> : null}
      </View>
      {reviews.isPending ? <Text style={typography.bodySmall}>Loading reviews.</Text> : null}
      {!reviews.isPending && rows.length === 0 ? <Text style={typography.bodySmall}>No reviews yet.</Text> : null}
      {rows.length > 0 ? (
        <View
          onLayout={(event) => {
            const next = event.nativeEvent.layout.width;
            setWidth((current) => (current === next ? current : next));
          }}
        >
          <ScrollView
            ref={scrollRef}
            accessibilityLabel="Shop reviews"
            horizontal
            nestedScrollEnabled
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              if (width <= 0) return;
              const next = Math.round(event.nativeEvent.contentOffset.x / width);
              setIndex(Math.min(Math.max(next, 0), rows.length - 1));
              dragging.current = false;
            }}
            onScrollBeginDrag={() => {
              dragging.current = true;
            }}
          >
            {rows.map((review) => (
              <View key={review.id} style={{ width }}>
                <View
                  style={{
                    height: spacing.xxxl * 4,
                    backgroundColor: colors.surface,
                    borderRadius: radius.xl,
                    padding: spacing.md,
                    gap: spacing.xs,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                    <Text numberOfLines={1} style={[typography.bodyMedium, { flex: 1 }]}>
                      {review.buyerName}
                    </Text>
                    <Text style={typography.caption}>{reviewDate(review.createdAt)}</Text>
                  </View>
                  <StarRating value={review.rating} />
                  {review.body ? (
                    <Text numberOfLines={3} style={typography.body}>
                      {review.body}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </ScrollView>
          {rows.length > 1 ? (
            <View
              pointerEvents="none"
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                gap: spacing.xs,
                marginTop: spacing.sm,
              }}
            >
              {rows.map((review, dot) => {
                const active = dot === index;
                return (
                  <View
                    key={review.id}
                    style={{
                      width: active ? spacing.lg : spacing.xs,
                      height: spacing.xs,
                      borderRadius: radius.pill,
                      backgroundColor: active ? colors.primary : colors.dot,
                      opacity: active ? 1 : motion.disabledOpacity,
                    }}
                  />
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
