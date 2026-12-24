import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { icon, spacing } from '@/constants/theme';

const stars = [1, 2, 3, 4, 5] as const;

type StarRatingProps = {
  value: number;
  onChange?: (value: number) => void;
  pulse?: number;
  animate?: boolean;
};

function PopStar({
  selected,
  pulse,
  animate,
  children,
}: {
  selected: boolean;
  pulse: number;
  animate: boolean;
  children: ReactNode;
}) {
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!animate || pulse === 0 || !selected) {
      scale.setValue(1);
      return;
    }
    scale.setValue(0.7);
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: true,
    }).start();
  }, [animate, pulse, scale, selected]);

  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}

export function StarRating({ value, onChange, pulse = 0, animate = true }: StarRatingProps) {
  return (
    <View accessibilityLabel={`${value} of 5 stars`} style={{ flexDirection: 'row', gap: spacing.xxs }}>
      {stars.map((star) => {
        const selected = star <= value;
        const mark = (
          <PopStar animate={Boolean(onChange) && animate} pulse={pulse} selected={selected}>
            <Icon color={selected ? 'warningInk' : 'textMuted'} filled={selected} name="star" size={icon.md} />
          </PopStar>
        );
        if (!onChange) return <View key={star}>{mark}</View>;
        return (
          <Pressable
            accessibilityLabel={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            hitSlop={spacing.xs}
            key={star}
            onPress={() => onChange(star)}
            style={{ minWidth: spacing.xxl, minHeight: spacing.xxl, alignItems: 'center', justifyContent: 'center' }}
          >
            {mark}
          </Pressable>
        );
      })}
    </View>
  );
}
