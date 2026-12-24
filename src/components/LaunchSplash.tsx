import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { themes } from '@/constants/theme';

/**
 * The launch story, told with the pieces of the real logo:
 * the power is out, the plug finds a socket, power runs down the cable into the
 * cart, the lights come on, and the cart drives off pulling the app into view.
 *
 * Everything is a pure function of one clock (milliseconds), so any frame can
 * be reproduced exactly. Positions are in logo.png pixels and scaled by S.
 */
const logo = require('@/assets/onboarding/logo.png');
const art = {
  cap: require('@/assets/splash/cap.png'),
  cart: require('@/assets/splash/cart.png'),
  plug: require('@/assets/splash/plug.png'),
  wheelBack: require('@/assets/splash/wheel-back.png'),
  wheelFront: require('@/assets/splash/wheel-front.png'),
  word: require('@/assets/splash/word.png'),
};

const logoWidth = 240;
const S = logoWidth / 428;
const logoHeight = Math.round(338 * S);
// Lime and violet are the same in both themes.
const { primary: lime, violet } = themes.dark.colors;
// Matches the native splash in app.json. Pure lime is too faint on it for thin lines.
const backdrop = '#FFFFFF';
const limeDeep = '#8FD91F';
const haze = '#C9BEFA';

const WAKE = 200;
const CROUCH = 560;
const LUNGE = 690;
const CLICK = 850;
const SURGE = 930;
const HIT = 1170;
const CAP_LAND = 1720;
const REV = 1700;
const GO = 1980;
const POP = 2090;
const WIPE = 2090;
const END = 2680;

const LIFT = 118;
const LEAN = 12;
const TAN = Math.tan((LEAN * Math.PI) / 180);
const COS = Math.cos((LEAN * Math.PI) / 180);
const BAND = 66;

const PIVOT = { x: 198, y: 238 };
const PLUG_BASE = { x: 102, y: 150 };
const CABLE_END = { x: 168, y: 184 };
const CABLE_BOX = { x: -150, y: -40, width: 340, height: 290 };
const COUPLER = { x: 103, bottom: 91 - LIFT, width: 68, height: 60 };

const letters = [
  [1, 53],
  [55, 94],
  [98, 158],
  [162, 204],
  [206, 244],
  [247, 281],
  [286, 327],
  [329, 342],
  [346, 383],
  [385, 426],
] as const;

const buildings = [
  { left: -3, width: 17, height: 74, cols: 3, rows: 4, order: 3, tank: false },
  { left: 12, width: 13, height: 116, cols: 2, rows: 7, order: 1, tank: true },
  { left: 27, width: 21, height: 58, cols: 5, rows: 3, order: 0, tank: false },
  { left: 46, width: 14, height: 96, cols: 3, rows: 6, order: 2, tank: false },
  { left: 62, width: 18, height: 66, cols: 4, rows: 3, order: 1, tank: true },
  { left: 78, width: 12, height: 128, cols: 2, rows: 8, order: 3, tank: false },
  { left: 91, width: 14, height: 82, cols: 3, rows: 5, order: 4, tank: false },
] as const;

const sparks = [
  { angle: 200, distance: 64, size: 5 },
  { angle: 168, distance: 84, size: 4 },
  { angle: 140, distance: 58, size: 6 },
  { angle: 112, distance: 78, size: 4 },
  { angle: 66, distance: 72, size: 5 },
  { angle: 38, distance: 60, size: 6 },
  { angle: 10, distance: 88, size: 4 },
  { angle: -22, distance: 62, size: 5 },
] as const;

const streaks = [
  { y: 96, width: 120, delay: 40, color: haze },
  { y: 134, width: 190, delay: 0, color: limeDeep },
  { y: 172, width: 90, delay: 70, color: '#8E6BFF' },
  { y: 206, width: 160, delay: 20, color: haze },
  { y: 246, width: 210, delay: 50, color: limeDeep },
] as const;

const puffs = [
  { delay: 0, size: 30, dx: -58, dy: -16 },
  { delay: 70, size: 22, dx: -84, dy: -4 },
  { delay: 140, size: 34, dx: -72, dy: -30 },
] as const;

function seg(t: number, from: number, to: number) {
  'worklet';
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}

function mix(from: number, to: number, u: number) {
  'worklet';
  return from + (to - from) * u;
}

function easeOut(u: number) {
  'worklet';
  return 1 - Math.pow(1 - u, 3);
}

function easeInOut(u: number) {
  'worklet';
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function overshoot(u: number) {
  'worklet';
  const k = 1.9;
  return 1 + (k + 1) * Math.pow(u - 1, 3) + k * Math.pow(u - 1, 2);
}

/** Damped wobble that starts at zero, for impacts. */
function ring(t: number, start: number, speed: number, decay: number) {
  'worklet';
  if (t <= start) return 0;
  const d = (t - start) / 1000;
  return Math.exp(-decay * d) * Math.sin(speed * d);
}

function cartPose(t: number, width: number) {
  'worklet';
  const rev = easeOut(seg(t, REV, GO - 60));
  const go = Math.pow(seg(t, GO, GO + 440), 2.3);
  const shaking = seg(t, REV, REV + 80) * (1 - seg(t, GO, GO + 60));
  const away = (width / 2 + 300) / S;
  return {
    x: -36 * rev + (away + 36) * go + shaking * Math.sin(t * 0.13) * 1.6,
    y: -30 * Math.sin(Math.PI * seg(t, HIT, HIT + 280)),
    rotate:
      -3 * Math.sin(Math.PI * seg(t, CROUCH, CLICK)) +
      5 * ring(t, HIT + 280, 26, 9) -
      13 * easeInOut(seg(t, REV + 60, GO)) +
      9 * easeOut(seg(t, GO + 120, GO + 420)),
    squash: 0.1 * ring(t, HIT + 280, 30, 11) + 0.08 * ring(t, CAP_LAND, 34, 12),
  };
}

function plugPose(t: number, width: number) {
  'worklet';
  const look = seg(t, WAKE, CROUCH);
  const crouch = easeOut(seg(t, CROUCH, LUNGE));
  const lunge = seg(t, LUNGE, CLICK);
  const reach = lunge * lunge * (3 - 2 * lunge);
  const sway = Math.sin(look * Math.PI * 3) * (1 - look * 0.6) * 17 * Math.min(1, look * 5);
  const pull = easeOut(seg(t, POP, POP + 190));
  const cart = cartPose(t, width);
  const flutter = Math.sin((t - POP) * 0.045) * 9 * pull;
  const seated = mix(14 * crouch, -LIFT, reach) - 9 * ring(t, CLICK, 34, 10) * (1 - pull);
  return {
    x: mix(-4 * crouch * (1 - reach), cart.x - 92, pull),
    y: mix(seated, -6 + flutter, pull),
    rotate: mix(mix(sway - 5 * crouch, 10.5, reach), -78 + flutter * 0.8, pull),
    squash: 0.12 * crouch * (1 - seg(t, LUNGE, LUNGE + 50)) - 0.12 * Math.sin(Math.PI * lunge),
  };
}

/** Cable control points, relative to the cart so the drawing area can stay small. */
function cablePoints(t: number, width: number) {
  'worklet';
  const cart = cartPose(t, width);
  const plug = plugPose(t, width);
  const a = (plug.rotate * Math.PI) / 180;
  const b = (cart.rotate * Math.PI) / 180;
  const x0 = PLUG_BASE.x + plug.x - cart.x;
  const y0 = PLUG_BASE.y + plug.y - cart.y;
  const ex = CABLE_END.x - PIVOT.x;
  const ey = CABLE_END.y - PIVOT.y;
  const x3 = PIVOT.x + ex * Math.cos(b) - ey * Math.sin(b);
  const y3 = PIVOT.y + ex * Math.sin(b) + ey * Math.cos(b);
  const extra = Math.max(0, Math.hypot(x3 - x0, y3 - y0) - 75);
  const k0 = 22 + extra * 0.42;
  const k1 = 45 + extra * 0.3;
  const dx = 0.18 * Math.cos(a) - 0.98 * Math.sin(a);
  const dy = 0.18 * Math.sin(a) + 0.98 * Math.cos(a);
  return [x0, y0, x0 + dx * k0, y0 + dy * k0, x3 - k1 * Math.cos(b), y3 - k1 * Math.sin(b), x3, y3];
}

function toPath(p: number[], dx: number, dy: number) {
  'worklet';
  return `M${p[0]! + dx} ${p[1]! + dy}C${p[2]! + dx} ${p[3]! + dy} ${p[4]! + dx} ${p[5]! + dy} ${p[6]! + dx} ${p[7]! + dy}`;
}

/** The stretch of a cubic between u0 and u1. */
function slice(p: number[], u0: number, u1: number) {
  'worklet';
  const out: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let axis = 0; axis < 2; axis++) {
    const a = p[axis]!;
    const b = p[axis + 2]!;
    const c = p[axis + 4]!;
    const d = p[axis + 6]!;
    const blossom = (r: number, s: number, q: number) => {
      const ab = mix(a, b, r);
      const bc = mix(b, c, r);
      const cd = mix(c, d, r);
      return mix(mix(ab, bc, s), mix(bc, cd, s), q);
    };
    out[axis] = blossom(u0, u0, u0);
    out[axis + 2] = blossom(u0, u0, u1);
    out[axis + 4] = blossom(u0, u1, u1);
    out[axis + 6] = blossom(u1, u1, u1);
  }
  return out;
}

/** Where the leaning trailing edge of the white panel crosses mid-screen. */
function wipeEdge(t: number, width: number, height: number) {
  'worklet';
  const u = seg(t, WIPE, END);
  const eased = u * u * (1.6 - 0.6 * u);
  const reach = (height / 2) * TAN + 12;
  return mix(-reach - BAND * 1.6, width + reach, eased);
}

export function BrandSplash() {
  return (
    <View accessibilityLabel="Campus Plug" accessibilityRole="image" style={styles.brand}>
      <StatusBar style="dark" />
      <Image accessible={false} contentFit="contain" source={logo} style={styles.logo} />
    </View>
  );
}

export function LaunchSplash({ onFinish }: { onFinish: () => void }) {
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const t = useSharedValue(0);

  useEffect(() => {
    let live = true;
    const finish = () => {
      if (live) onFinish();
    };
    void SplashScreen.hideAsync();

    if (reduceMotion) {
      const hold = setTimeout(finish, 280);
      return () => {
        live = false;
        clearTimeout(hold);
      };
    }

    t.set(
      withTiming(END, { duration: END, easing: Easing.linear }, (done) => {
        if (done) scheduleOnRN(finish);
      }),
    );
    return () => {
      live = false;
      cancelAnimation(t);
    };
  }, [onFinish, reduceMotion, t]);

  if (reduceMotion) {
    return (
      <View style={styles.fill}>
        <BrandSplash />
      </View>
    );
  }

  // A tap plays the rest at triple speed instead of cutting it off.
  const hurry = () => {
    const left = Math.max(1, (END - t.get()) / 3);
    t.set(
      withTiming(END, { duration: left, easing: Easing.linear }, (done) => {
        if (done) scheduleOnRN(onFinish);
      }),
    );
  };

  return (
    <Pressable
      accessibilityLabel="Campus Plug"
      accessibilityRole="image"
      onPress={hurry}
      style={styles.fill}
    >
      <StatusBar style="dark" />
      <SplashScene height={height} t={t} width={width} />
    </Pressable>
  );
}

type SceneProps = { t: SharedValue<number>; width: number; height: number };

function SplashScene({ t, width, height }: SceneProps) {
  // Push in for the plug, kick when the power lands, pull back before the exit.
  const camera = useAnimatedStyle(() => {
    const push = easeInOut(seg(t.value, WAKE, CLICK)) * (1 - easeInOut(seg(t.value, REV - 60, GO)));
    const kick = ring(t.value, CLICK, 60, 14) * 5 + ring(t.value, HIT, 52, 9) * 7;
    return {
      transform: [
        { translateX: kick },
        { translateY: 34 * push + kick * 0.6 },
        { scale: 1 + 0.26 * push + 0.05 * ring(t.value, HIT, 14, 7) },
      ],
    };
  });

  return (
    <View pointerEvents="none" style={styles.scene}>
      <Panel height={height} t={t} width={width} />
      <Skyline t={t} />
      <Animated.View style={[styles.stage, camera]}>
        <Glow t={t} />
        <Coupler height={height} t={t} />
        <Streaks t={t} width={width} />
        <Cable t={t} width={width} />
        <Cart t={t} width={width} />
        <Plug t={t} width={width} />
        <CouplerFront height={height} t={t} />
        <Burst t={t} />
        {letters.map(([from, to], index) => (
          <Letter from={from} height={height} index={index} key={from} t={t} to={to} width={width} />
        ))}
      </Animated.View>
    </View>
  );
}

function Panel({ t, width, height }: SceneProps) {
  const panelWidth = width * 1.5 + height * 0.6;
  const panelHeight = height * 1.1 + panelWidth * 0.5;
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: wipeEdge(t.value, width, height) + panelWidth / 2 / COS - panelWidth / 2 },
      { rotate: `${LEAN}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[styles.panel, { width: panelWidth, height: panelHeight, top: (height - panelHeight) / 2 }, style]}
    >
      <View style={styles.bandViolet} />
      <View style={styles.bandLime} />
    </Animated.View>
  );
}

function Skyline({ t }: { t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const rise = easeOut(seg(t.value, WAKE, 680));
    const sink = Math.pow(seg(t.value, GO + 20, GO + 260), 2);
    return { transform: [{ translateY: 150 * (1 - rise) + 170 * sink - 5 * ring(t.value, HIT, 28, 9) }] };
  });

  return (
    <Animated.View style={[styles.skyline, style]}>
      {buildings.map((building) => (
        <Building key={building.left} {...building} t={t} />
      ))}
      <View style={styles.ground} />
    </Animated.View>
  );
}

function Building({
  left,
  width,
  height,
  cols,
  rows,
  order,
  tank,
  t,
}: (typeof buildings)[number] & { t: SharedValue<number> }) {
  const start = HIT + 30 + order * 75;
  const lit = useAnimatedStyle(() => {
    const u = seg(t.value, start, start + 190);
    // One failed flicker before the lights hold.
    return { opacity: u === 0 ? 0 : u < 0.3 ? 0.9 : u < 0.55 ? 0.15 : 1 };
  });
  const cells = Array.from({ length: cols * rows }, (_, index) => index);
  const isOn = (cell: number) => (cell * 7 + order * 5 + cols) % 5 > 1;

  return (
    <View style={[styles.building, { left: `${left}%`, width: `${width}%`, height }]}>
      {tank ? (
        <View style={styles.tank}>
          <View style={styles.tankBody} />
          <View style={styles.tankStand} />
        </View>
      ) : null}
      <View style={styles.windows}>
        {cells.map((cell) => (
          <View key={cell} style={[styles.windowCell, { width: `${100 / cols}%`, height: `${100 / rows}%` }]}>
            <View style={styles.window} />
          </View>
        ))}
      </View>
      <Animated.View style={[styles.windows, lit]}>
        {cells.map((cell) => (
          <View key={cell} style={[styles.windowCell, { width: `${100 / cols}%`, height: `${100 / rows}%` }]}>
            {isOn(cell) ? <View style={[styles.window, cell % 4 === 1 ? styles.windowWarm : styles.windowLit]} /> : null}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

function Glow({ t }: { t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const on = easeOut(seg(t.value, HIT, HIT + 160));
    const off = seg(t.value, GO, GO + 200);
    return {
      opacity: on * (0.72 + 0.6 * ring(t.value, HIT, 9, 5)) * (1 - off),
      transform: [{ scale: mix(0.35, 1, overshoot(seg(t.value, HIT, HIT + 360))) }],
    };
  });

  return (
    <Animated.View style={[styles.glow, style]}>
      <Svg height={440} width={440}>
        <Defs>
          <RadialGradient cx="50%" cy="50%" id="splashGlow" r="50%">
            <Stop offset="0" stopColor="#D9FFA0" stopOpacity={0.5} />
            <Stop offset="0.4" stopColor="#7C5CFF" stopOpacity={0.34} />
            <Stop offset="1" stopColor={violet} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={220} cy={220} fill="url(#splashGlow)" r={220} />
      </Svg>
    </Animated.View>
  );
}

function couplerShift(t: number, height: number) {
  'worklet';
  const drop = easeOut(seg(t, WAKE + 30, WAKE + 330));
  const retreat = Math.pow(seg(t, POP + 20, POP + 230), 2);
  const bob = 7 * ring(t, WAKE + 250, 22, 9) - 9 * S * ring(t, CLICK, 34, 10);
  return -(height / 2) * (1 - drop) - height * 0.6 * retreat + bob;
}

/** Cord and the power that runs down it. Sits behind the plug. */
function Coupler({ t, height }: { t: SharedValue<number>; height: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: couplerShift(t.value, height) }] }));
  const cordHeight = height * 0.75;
  const pulse = useAnimatedStyle(() => {
    const u = seg(t.value, CLICK - 20, SURGE + 20);
    return {
      opacity: u > 0 && u < 1 ? 1 : 0,
      transform: [{ translateY: mix(cordHeight * 0.35, cordHeight, u) }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.cord,
        { height: cordHeight, top: (COUPLER.bottom - COUPLER.height + 6) * S - cordHeight },
        style,
      ]}
    >
      <Animated.View style={[styles.cordPulse, pulse]} />
    </Animated.View>
  );
}

/** Socket body, drawn over the prongs so they disappear into it. */
function CouplerFront({ t, height }: { t: SharedValue<number>; height: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: couplerShift(t.value, height) }] }));
  const led = useAnimatedStyle(() => ({ opacity: seg(t.value, CLICK, CLICK + 50) }));

  return (
    <Animated.View style={[styles.coupler, style]}>
      <Svg height={COUPLER.height * S} viewBox="0 0 68 60" width={COUPLER.width * S}>
        <Defs>
          <LinearGradient id="splashSocket" x1="0" x2="1" y1="0" y2="0">
            <Stop offset="0" stopColor="#8154FF" />
            <Stop offset="0.45" stopColor="#5B2BE0" />
            <Stop offset="1" stopColor="#35109A" />
          </LinearGradient>
        </Defs>
        <Rect fill="#3A12A6" height={16} rx={5} width={24} x={22} y={0} />
        <Path d="M14 10H54Q66 10 66 24V52Q66 60 58 60H10Q2 60 2 52V24Q2 10 14 10Z" fill="url(#splashSocket)" />
        <Path d="M10 26Q10 17 18 17" fill="none" stroke="#B79DFF" strokeLinecap="round" strokeWidth={3} />
        <Rect fill="#240A72" height={8} rx={4} width={44} x={12} y={38} />
      </Svg>
      <Animated.View style={[styles.led, led]} />
    </Animated.View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function Cable({ t, width }: { t: SharedValue<number>; width: number }) {
  const place = useAnimatedStyle(() => {
    const cart = cartPose(t.value, width);
    return { transform: [{ translateX: cart.x * S }, { translateY: cart.y * S }] };
  });
  const shade = useAnimatedProps(() => ({ d: toPath(cablePoints(t.value, width), 0, 1) }));
  const body = useAnimatedProps(() => ({ d: toPath(cablePoints(t.value, width), 0, 0) }));
  const shine = useAnimatedProps(() => ({ d: toPath(cablePoints(t.value, width), 1, -2) }));
  const halo = useAnimatedProps(() => {
    const u = seg(t.value, SURGE, HIT + 30);
    return {
      d: toPath(slice(cablePoints(t.value, width), Math.max(0, u * 1.45 - 0.45), Math.min(1, u * 1.45)), 0, 0),
      strokeOpacity: u > 0 && u < 1 ? 0.35 : 0,
    };
  });
  const current = useAnimatedProps(() => {
    const u = seg(t.value, SURGE, HIT + 30);
    return {
      d: toPath(slice(cablePoints(t.value, width), Math.max(0, u * 1.45 - 0.45), Math.min(1, u * 1.45)), 0, 0),
      strokeOpacity: u > 0 && u < 1 ? 1 : 0,
    };
  });

  return (
    <Animated.View style={[styles.cable, place]}>
      <Svg
        height={CABLE_BOX.height * S}
        viewBox={`${CABLE_BOX.x} ${CABLE_BOX.y} ${CABLE_BOX.width} ${CABLE_BOX.height}`}
        width={CABLE_BOX.width * S}
      >
        <AnimatedPath animatedProps={shade} fill="none" stroke="#3B12A0" strokeLinecap="round" strokeWidth={13} />
        <AnimatedPath animatedProps={body} fill="none" stroke="#4F1BC8" strokeLinecap="round" strokeWidth={9} />
        <AnimatedPath animatedProps={shine} fill="none" stroke="#7331EE" strokeLinecap="round" strokeWidth={3.5} />
        <AnimatedPath animatedProps={halo} fill="none" stroke={lime} strokeLinecap="round" strokeWidth={26} />
        <AnimatedPath animatedProps={current} fill="none" stroke="#EDFFC2" strokeLinecap="round" strokeWidth={9} />
      </Svg>
    </Animated.View>
  );
}

function Cart({ t, width }: { t: SharedValue<number>; width: number }) {
  const cart = useAnimatedStyle(() => {
    const pose = cartPose(t.value, width);
    return {
      transform: [
        { translateX: pose.x * S },
        { translateY: pose.y * S },
        { rotate: `${pose.rotate}deg` },
        { scaleX: 1 + pose.squash * 0.6 },
        { scaleY: 1 - pose.squash },
      ],
    };
  });
  // The cap is late to leave: it hangs where the cart was, then gives chase.
  const seat = useAnimatedStyle(() => {
    const pose = cartPose(t.value - 85 * seg(t.value, GO, GO + 85), width);
    return {
      transform: [
        { translateX: pose.x * S },
        { translateY: pose.y * S },
        { rotate: `${pose.rotate}deg` },
        { scaleY: 1 - pose.squash },
      ],
    };
  });
  const cap = useAnimatedStyle(() => {
    const u = seg(t.value, HIT + 20, CAP_LAND);
    const chase = easeOut(seg(t.value, GO + 20, GO + 220));
    return {
      transform: [
        { translateX: -10 * chase * S },
        { translateY: (-190 * 4 * u * (1 - u) - 46 * chase) * S },
        { rotate: `${360 * easeInOut(u) - 24 * chase}deg` },
      ],
    };
  });

  return (
    <>
      {puffs.map((puff) => (
        <Puff key={puff.delay} {...puff} t={t} />
      ))}
      <Animated.View style={[styles.body, cart]}>
        <Image accessible={false} source={art.wheelBack} style={at(176, 218, 44, 42)} />
        <Image accessible={false} source={art.wheelFront} style={at(260, 212, 45, 44)} />
        <Image accessible={false} source={art.cart} style={at(140, 81, 200, 139)} />
      </Animated.View>
      <Animated.View style={[styles.body, seat]}>
        <Animated.View style={[at(150, 1, 169, 119), styles.cap, cap]}>
          <Image accessible={false} source={art.cap} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </Animated.View>
    </>
  );
}

function Plug({ t, width }: { t: SharedValue<number>; width: number }) {
  const style = useAnimatedStyle(() => {
    const pose = plugPose(t.value, width);
    return {
      transform: [
        { translateX: pose.x * S },
        { translateY: pose.y * S },
        { rotate: `${pose.rotate}deg` },
        { scaleX: 1 + pose.squash },
        { scaleY: 1 - pose.squash },
      ],
    };
  });

  return (
    <Animated.View style={[at(59, 58, 67, 98), styles.plug, style]}>
      <Image accessible={false} source={art.plug} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

function Letter({
  from,
  to,
  index,
  t,
  width,
  height,
}: SceneProps & { from: number; to: number; index: number }) {
  const start = HIT + 60 + index * 38;
  const home = width / 2 - logoWidth / 2 + from * S;
  const row = (305 - 169) * S;
  const move = useAnimatedStyle(() => {
    const hop = Math.sin(Math.PI * seg(t.value, start, start + 210));
    // The lime edge bulldozes the letters off screen.
    const edge = wipeEdge(t.value, width, height) - row * TAN + (BAND - 4) / COS;
    const push = Math.max(0, edge + index * 7 - home);
    const tumble = Math.min(1, push / 50);
    return {
      transform: [
        { translateX: push },
        { translateY: -9 * hop - Math.abs(Math.sin(push * 0.03 + index)) * 20 * tumble },
        { rotate: `${tumble * (12 + 16 * Math.sin(push * 0.025 + index * 1.7))}deg` },
        { scale: 1 + 0.12 * hop },
      ],
    };
  });
  // Colour drains out when the power goes, and comes back letter by letter.
  const ink = useAnimatedStyle(() => ({
    opacity: 1 - 0.84 * seg(t.value, WAKE, CROUCH) + 0.84 * seg(t.value, start, start + 90),
  }));
  const crop = { left: -(from - 0.5) * S, width: logoWidth, height: 66 * S };

  return (
    <Animated.View style={[at(from - 0.5, 272, to - from + 2, 66), styles.letter, move]}>
      <Animated.View style={[styles.letterArt, crop, ink]}>
        <Image accessible={false} contentFit="fill" source={art.word} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </Animated.View>
  );
}

function Burst({ t }: { t: SharedValue<number> }) {
  const ringStyle = useAnimatedStyle(() => {
    const u = seg(t.value, CLICK, CLICK + 380);
    return {
      opacity: u > 0 ? 0.8 * (1 - u) : 0,
      transform: [{ scale: mix(0.2, 1.5, easeOut(u)) }],
    };
  });

  return (
    <View style={styles.burst}>
      <Animated.View style={[styles.shock, ringStyle]} />
      {sparks.map((spark) => (
        <Spark key={spark.angle} {...spark} t={t} />
      ))}
    </View>
  );
}

function Spark({ angle, distance, size, t }: (typeof sparks)[number] & { t: SharedValue<number> }) {
  const radians = (angle * Math.PI) / 180;
  const style = useAnimatedStyle(() => {
    // Fires when the plug lands and again when it is ripped out.
    const start = t.value >= POP ? POP : CLICK;
    const u = seg(t.value, start, start + 340);
    const out = easeOut(u) * distance;
    return {
      opacity: u > 0 ? 1 - u * u : 0,
      transform: [
        { translateX: Math.cos(radians) * out },
        { translateY: Math.sin(radians) * out + 34 * u * u },
        { rotate: `${angle + 90}deg` },
        { scaleY: mix(1.4, 0.3, u) },
      ],
    };
  });

  return <Animated.View style={[styles.spark, { width: size, height: size * 2.6, marginLeft: -size / 2 }, style]} />;
}

function Puff({ delay, size, dx, dy, t }: (typeof puffs)[number] & { t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const u = seg(t.value, REV + 90 + delay, REV + 430 + delay);
    return {
      opacity: u > 0 ? 0.34 * (1 - u) : 0,
      transform: [{ translateX: dx * easeOut(u) }, { translateY: dy * u }, { scale: mix(0.3, 1.25, easeOut(u)) }],
    };
  });

  return <Animated.View style={[styles.puff, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

function Streaks({ t, width }: { t: SharedValue<number>; width: number }) {
  return streaks.map((streak) => <Streak key={streak.y} {...streak} screen={width} t={t} />);
}

function Streak({
  y,
  width,
  delay,
  color,
  screen,
  t,
}: (typeof streaks)[number] & { screen: number; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const u = seg(t.value, GO + delay, GO + delay + 130);
    return {
      opacity: u * 0.9,
      transform: [{ translateX: (cartPose(t.value - delay * 0.5, screen).x + 110) * S - width }, { scaleX: u }],
    };
  });

  return <Animated.View style={[styles.streak, { top: y * S, width, backgroundColor: color }, style]} />;
}

function at(left: number, top: number, width: number, height: number) {
  return { position: 'absolute' as const, left: left * S, top: top * S, width: width * S, height: height * S };
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  scene: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  stage: {
    width: logoWidth,
    height: logoHeight,
  },
  brand: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: backdrop,
  },
  logo: {
    width: logoWidth,
    height: logoHeight,
  },
  panel: {
    position: 'absolute',
    left: 0,
    flexDirection: 'row',
    backgroundColor: backdrop,
  },
  bandViolet: {
    width: 22,
    backgroundColor: violet,
  },
  bandLime: {
    width: BAND - 22,
    backgroundColor: lime,
  },
  skyline: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: 150,
  },
  ground: {
    position: 'absolute',
    right: 0,
    bottom: -20,
    left: 0,
    height: 32,
    backgroundColor: '#D9D0FA',
  },
  building: {
    position: 'absolute',
    bottom: 10,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: '#E6E0FC',
  },
  tank: {
    position: 'absolute',
    top: -20,
    left: '18%',
    width: 18,
    height: 20,
    alignItems: 'center',
  },
  tankBody: {
    width: 18,
    height: 14,
    borderRadius: 4,
    backgroundColor: '#E6E0FC',
  },
  tankStand: {
    width: 12,
    height: 6,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: '#E6E0FC',
  },
  windows: {
    position: 'absolute',
    top: 8,
    right: 5,
    bottom: 10,
    left: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  windowCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  window: {
    width: 6,
    height: 7,
    borderRadius: 1,
    backgroundColor: '#F7F4FF',
  },
  windowLit: {
    backgroundColor: violet,
  },
  windowWarm: {
    backgroundColor: limeDeep,
  },
  glow: {
    position: 'absolute',
    top: 135 * S - 220,
    left: 230 * S - 220,
    width: 440,
    height: 440,
  },
  cord: {
    position: 'absolute',
    left: COUPLER.x * S - 3,
    width: 6,
    overflow: 'hidden',
    backgroundColor: '#4F1BC8',
  },
  cordPulse: {
    position: 'absolute',
    top: -70,
    width: 6,
    height: 70,
    backgroundColor: '#EDFFC2',
  },
  coupler: {
    position: 'absolute',
    top: (COUPLER.bottom - COUPLER.height) * S,
    left: (COUPLER.x - COUPLER.width / 2) * S,
    width: COUPLER.width * S,
    height: COUPLER.height * S,
  },
  led: {
    position: 'absolute',
    top: 38 * S,
    left: 12 * S,
    width: 44 * S,
    height: 8 * S,
    borderRadius: 4 * S,
    backgroundColor: lime,
  },
  cable: {
    position: 'absolute',
    top: CABLE_BOX.y * S,
    left: CABLE_BOX.x * S,
    width: CABLE_BOX.width * S,
    height: CABLE_BOX.height * S,
  },
  body: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: logoWidth,
    height: logoHeight,
    transformOrigin: `${PIVOT.x * S}px ${PIVOT.y * S}px`,
  },
  cap: {
    transformOrigin: `${88 * S}px ${50 * S}px`,
  },
  plug: {
    transformOrigin: `${(PLUG_BASE.x - 59) * S}px ${(PLUG_BASE.y - 58) * S}px`,
  },
  letter: {
    overflow: 'hidden',
  },
  letterArt: {
    position: 'absolute',
    top: 0,
  },
  burst: {
    position: 'absolute',
    top: COUPLER.bottom * S,
    left: COUPLER.x * S,
  },
  shock: {
    position: 'absolute',
    top: -60,
    left: -60,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: violet,
  },
  spark: {
    position: 'absolute',
    borderRadius: 3,
    backgroundColor: limeDeep,
  },
  puff: {
    position: 'absolute',
    top: 240 * S,
    left: 165 * S,
    backgroundColor: haze,
  },
  streak: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
  },
});
