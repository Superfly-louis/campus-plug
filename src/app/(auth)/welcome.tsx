import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { gradientAxis, layout, motion, photoScrim, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

const logo = require('@/assets/onboarding/logo.png');
const logoWidth = 168;
const logoHeight = Math.round((logoWidth * 338) / 428);

const slides = [
  {
    key: 'shop',
    source: require('@/assets/onboarding/shop.jpg'),
    title: 'Shop your campus.',
    body: 'Bags, meals, and more from students around you.',
  },
  {
    key: 'browse',
    source: require('@/assets/onboarding/browse.jpg'),
    title: 'Find it fast.',
    body: 'Browse real shops, photos, and prices in cedis.',
  },
  {
    key: 'sell',
    source: require('@/assets/onboarding/sell.jpg'),
    title: 'Sell from your room.',
    body: 'List a product and meet the buyer on campus.',
  },
] as const;

export default function WelcomeScreen() {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [index, setIndex] = useState(0);
  const slide = slides[index] ?? slides[0];

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (frame.width <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / frame.width);
    const clamped = Math.min(Math.max(next, 0), slides.length - 1);
    setIndex((current) => (current === clamped ? current : clamped));
  }

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.backgroundDeep }}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setFrame((current) => (current.width === width && current.height === height ? current : { width, height }));
      }}
    >
      <StatusBar style="light" />
      <ScrollView
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      >
        {slides.map((item) => (
          <View key={item.key} style={{ width: frame.width, height: frame.height }}>
            {frame.width > 0 ? (
              <Image
                accessible={false}
                contentFit="cover"
                source={item.source}
                style={{ width: frame.width, height: frame.height, backgroundColor: colors.backgroundDeep }}
              />
            ) : null}
          </View>
        ))}
      </ScrollView>
      <LinearGradient
        colors={photoScrim}
        end={gradientAxis.end}
        locations={[0, 0.38, 1]}
        pointerEvents="none"
        start={gradientAxis.start}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
        <View
          accessibilityLabel="Campus Plug"
          accessibilityRole="header"
          pointerEvents="none"
          style={{ alignItems: 'center', paddingTop: insets.top + spacing.sm }}
        >
          <Image
            accessible={false}
            contentFit="contain"
            source={logo}
            style={{ width: logoWidth, height: logoHeight }}
          />
        </View>
        <View pointerEvents="none" style={{ flex: 1 }} />
        <View
          pointerEvents="box-none"
          style={{
            paddingHorizontal: layout.screenPadding,
            paddingBottom: insets.bottom + spacing.md,
            gap: spacing.md,
          }}
        >
          <View pointerEvents="none" style={{ gap: spacing.xs }}>
            <Text accessibilityLiveRegion="polite" style={[typography.hero, { color: colors.paper }]}>
              {slide.title}
            </Text>
            <Text style={[typography.body, { color: colors.paper }]}>{slide.body}</Text>
          </View>
          <View pointerEvents="none" style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }}>
            {slides.map((item, dot) => {
              const active = dot === index;
              return (
                <View
                  key={item.key}
                  style={{
                    width: active ? spacing.lg : spacing.xs,
                    height: spacing.xs,
                    borderRadius: radius.pill,
                    backgroundColor: colors.paper,
                    opacity: active ? 1 : motion.disabledOpacity,
                  }}
                />
              );
            })}
          </View>
          <Button label="Get started" onPress={() => router.push('/sign-up')} />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/sign-in')}
            style={{ minHeight: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={[typography.button, { color: colors.paper }]}>I already have an account</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
