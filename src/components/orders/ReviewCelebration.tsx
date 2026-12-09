import { useState } from 'react';
import { Platform, View } from 'react-native';
import LottieView from 'lottie-react-native';

import reviewStars from '@/assets/animations/review-stars.json';

type ReviewCelebrationProps = {
  playId: number;
  height: number;
  onFinish?: () => void;
};

export function ReviewCelebration({ playId, height, onFinish }: ReviewCelebrationProps) {
  const [width, setWidth] = useState(0);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height, width: '100%' }}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        setWidth((current) => (current === next ? current : next));
      }}
    >
      {width > 0 ? (
        <LottieView
          key={playId}
          autoPlay
          loop={false}
          resizeMode="contain"
          source={reviewStars}
          style={{ width, height }}
          {...(Platform.OS === 'web' ? { webStyle: { width, height } } : {})}
          onAnimationFailure={() => onFinish?.()}
          onAnimationFinish={(cancelled) => {
            if (!cancelled) onFinish?.();
          }}
        />
      ) : null}
    </View>
  );
}
