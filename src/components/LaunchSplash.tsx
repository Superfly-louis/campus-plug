import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, View } from 'react-native';

import { colors, motion } from '@/constants/theme';

const logo = require('@/assets/onboarding/logo.png');
const logoWidth = 240;
const logoHeight = Math.round((logoWidth * 338) / 428);
const holdMs = motion.secondMs * 2;
const fadeMs = 320;

export function BrandSplash() {
  return (
    <View
      accessibilityLabel="Campus Plug"
      accessibilityRole="image"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
      }}
    >
      <StatusBar style="light" />
      <Image
        accessible={false}
        contentFit="contain"
        source={logo}
        style={{ width: logoWidth, height: logoHeight }}
      />
    </View>
  );
}

export function LaunchSplash({ onFinish }: { onFinish: () => void }) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let cancelled = false;
    let reduceMotion = false;
    let fade: Animated.CompositeAnimation | undefined;

    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      reduceMotion = value;
    });

    const hold = setTimeout(() => {
      if (cancelled) return;
      if (reduceMotion) {
        onFinish();
        return;
      }
      fade = Animated.timing(opacity, {
        toValue: 0,
        duration: fadeMs,
        useNativeDriver: true,
      });
      fade.start(({ finished }) => {
        if (finished && !cancelled) onFinish();
      });
    }, holdMs);

    const reveal = setTimeout(() => {
      void SplashScreen.hideAsync();
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(hold);
      clearTimeout(reveal);
      fade?.stop();
    };
  }, [onFinish, opacity]);

  return (
    <Animated.View
      accessibilityLabel="Campus Plug"
      accessibilityRole="image"
      onLayout={() => {
        void SplashScreen.hideAsync();
      }}
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
        opacity,
      }}
    >
      <BrandSplash />
    </Animated.View>
  );
}
