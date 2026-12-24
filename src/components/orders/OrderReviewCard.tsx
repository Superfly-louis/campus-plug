import { useEffect, useState } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';

import { ReviewCelebration } from '@/components/orders/ReviewCelebration';
import { StarRating } from '@/components/orders/StarRating';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InlineError } from '@/components/ui/InlineError';
import { TextField } from '@/components/ui/TextField';
import { limits, spacing } from '@/constants/theme';
import { useOrderReview, useSubmitOrderReview } from '@/hooks/queries/useReviews';
import { toFriendlyError } from '@/lib/errors';
import { useTheme } from '@/lib/themeMode';

const thanksMs = 2600;

export function OrderReviewCard({ orderId }: { orderId: string }) {
  const { typography } = useTheme();
  const existing = useOrderReview(orderId, true);
  const submit = useSubmitOrderReview(orderId);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const [thanks, setThanks] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const review = existing.data;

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
    if (!thanks) return undefined;
    const timer = setTimeout(() => setThanks(false), thanksMs);
    return () => clearTimeout(timer);
  }, [thanks]);

  function choose(next: number) {
    setRating(next);
    setPulse((current) => current + 1);
  }

  async function send() {
    setError(null);
    if (rating < 1) {
      setError('Choose a rating from 1 to 5.');
      return;
    }
    try {
      await submit.mutateAsync({ rating, body });
      if (!reduceMotion) setThanks(true);
    } catch (caught) {
      setError(toFriendlyError(caught));
    }
  }

  if (thanks) {
    return (
      <Card>
        <Text style={typography.h2}>Thanks for your review</Text>
        <ReviewCelebration height={140} playId={pulse} onFinish={() => setThanks(false)} />
        <Text style={typography.bodySmall}>Your rating is on the shop.</Text>
      </Card>
    );
  }

  return (
    <Card>
      <Text style={typography.h2}>{review ? 'Your review' : 'Review this shop'}</Text>
      {existing.isPending ? <Text style={typography.bodySmall}>Loading your review.</Text> : null}
      {review ? (
        <View style={{ gap: spacing.xs }}>
          <StarRating value={review.rating} />
          {review.body ? <Text style={typography.body}>{review.body}</Text> : null}
        </View>
      ) : existing.isPending ? null : (
        <View style={{ gap: spacing.sm }}>
          <Text style={typography.bodySmall}>How was this order? One review for each completed order.</Text>
          <StarRating animate={!reduceMotion} onChange={choose} pulse={pulse} value={rating} />
          <TextField
            label="Comment"
            multiline
            onChangeText={setBody}
            placeholder="Optional"
            value={body}
          />
          <Text style={typography.caption}>{`${body.trim().length}/${limits.reviewBodyMax}`}</Text>
          {error ? <InlineError message={error} /> : null}
          <Button label="Send review" loading={submit.isPending} onPress={() => void send()} />
        </View>
      )}
    </Card>
  );
}
