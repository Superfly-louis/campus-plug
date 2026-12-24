import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { layout, marketplace, motion, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/lib/themeMode';

type ImageCarouselProps = {
  images: readonly string[];
  accessibilityLabel?: string;
};

export function ImageCarousel({ images, accessibilityLabel = 'Product photos' }: ImageCarouselProps) {
  const { colors } = useTheme();
  const viewerRef = useRef<ScrollViewInstance>(null);
  const openIndex = useRef(0);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerWidth, setViewerWidth] = useState(0);
  const [viewerHeight, setViewerHeight] = useState(0);
  const [viewerIndex, setViewerIndex] = useState(0);
  const frames = images.length > 0 ? images : [''];

  useEffect(() => {
    if (!viewerOpen || viewerWidth <= 0) return;
    viewerRef.current?.scrollTo({ x: openIndex.current * viewerWidth, animated: false });
  }, [viewerOpen, viewerWidth]);

  function openViewer(frame: number) {
    openIndex.current = frame;
    setViewerIndex(frame);
    setViewerOpen(true);
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        setWidth((current) => (current === next ? current : next));
      }}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          if (width <= 0) return;
          const next = Math.round(event.nativeEvent.contentOffset.x / width);
          setIndex((current) => (current === next ? current : next));
        }}
      >
        {frames.map((uri, frame) => (
          <View
            key={`${uri}-${frame}`}
            style={{
              width,
              height: marketplace.carouselHeight,
              borderBottomLeftRadius: radius.xl,
              borderBottomRightRadius: radius.xl,
              overflow: 'hidden',
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {uri ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View full picture, ${accessibilityLabel}`}
                onPress={() => openViewer(frame)}
                style={({ pressed }) => ({
                  width: '100%',
                  height: '100%',
                  opacity: pressed ? motion.pressedOpacity : 1,
                })}
              >
                <Image source={{ uri }} contentFit="cover" style={{ width: '100%', height: '100%' }} />
              </Pressable>
            ) : (
              <Icon name="package" color="lilacInk" />
            )}
          </View>
        ))}
      </ScrollView>
      {images.length > 1 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: spacing.md,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'center',
            gap: spacing.xs,
          }}
        >
          {images.map((uri, dot) => (
            <View
              key={`${uri}-${dot}`}
              style={{
                width: dot === index ? spacing.xl : spacing.xs,
                height: spacing.xs,
                borderRadius: radius.pill,
                backgroundColor: colors.primary,
              }}
            />
          ))}
        </View>
      ) : null}
      <Modal
        animationType="fade"
        transparent
        visible={viewerOpen}
        onRequestClose={() => setViewerOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: colors.backgroundDeep }}>
          <StatusBar style="light" />
          <ScrollView
            ref={viewerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={{ flex: 1 }}
            onLayout={(event) => {
              const nextWidth = event.nativeEvent.layout.width;
              const nextHeight = event.nativeEvent.layout.height;
              setViewerWidth((current) => (current === nextWidth ? current : nextWidth));
              setViewerHeight((current) => (current === nextHeight ? current : nextHeight));
            }}
            onMomentumScrollEnd={(event) => {
              if (viewerWidth <= 0) return;
              const next = Math.round(event.nativeEvent.contentOffset.x / viewerWidth);
              setViewerIndex(Math.min(Math.max(next, 0), images.length - 1));
            }}
          >
            {images.map((uri, frame) => (
              <View
                key={`${uri}-full-${frame}`}
                style={{
                  width: viewerWidth,
                  height: viewerHeight,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Image
                  accessibilityLabel={`${accessibilityLabel}, photo ${frame + 1}`}
                  contentFit="contain"
                  source={{ uri }}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
            ))}
          </ScrollView>
          <SafeAreaView
            edges={['top', 'left', 'right']}
            pointerEvents="box-none"
            style={{ position: 'absolute', top: 0, left: 0, right: 0 }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close picture"
              onPress={() => setViewerOpen(false)}
              style={({ pressed }) => ({
                marginTop: spacing.md,
                marginLeft: spacing.md,
                width: layout.minTouchTarget,
                height: layout.minTouchTarget,
                borderRadius: radius.pill,
                backgroundColor: colors.overlay,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? motion.pressedOpacity : 1,
              })}
            >
              <Icon color="paper" name="x" />
            </Pressable>
          </SafeAreaView>
          {images.length > 1 ? (
            <SafeAreaView edges={['bottom']} pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  paddingBottom: spacing.md,
                }}
              >
                {images.map((uri, dot) => (
                  <View
                    key={`${uri}-full-dot-${dot}`}
                    style={{
                      width: dot === viewerIndex ? spacing.xl : spacing.xs,
                      height: spacing.xs,
                      borderRadius: radius.pill,
                      backgroundColor: colors.primary,
                    }}
                  />
                ))}
              </View>
            </SafeAreaView>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
