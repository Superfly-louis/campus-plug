import type { CSSProperties } from 'react';
import { Img, staticFile, useVideoConfig } from 'remotion';

import { c } from './brand';
import { cue } from './cues';
import { useTall } from './layout';
import { easeInOut, easeOut, mix, overshoot, ring, seg } from './motion';

/**
 * The app's launch splash, staged for the film. Same parts, same poses, slower
 * clock. Positions are in logo.png pixels and scaled by S.
 */
const LIFT = 118;
const POP = cue.go + 0.12;

const PIVOT = { x: 198, y: 238 };
const PLUG_BASE = { x: 102, y: 150 };
const CABLE_END = { x: 168, y: 184 };
const COUPLER = { x: 103, bottom: 91 - LIFT, width: 68, height: 60 };
const TAIL = 900;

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

const sparks = [
  [200, 170, 11],
  [168, 230, 9],
  [140, 150, 13],
  [112, 210, 9],
  [66, 190, 11],
  [38, 160, 13],
  [10, 240, 9],
  [-22, 170, 11],
] as const;

const streaks = [
  { y: 96, width: 360, delay: 0.04, color: c.haze },
  { y: 134, width: 560, delay: 0, color: c.limeDeep },
  { y: 172, width: 280, delay: 0.07, color: '#8E6BFF' },
  { y: 206, width: 480, delay: 0.02, color: c.haze },
  { y: 246, width: 620, delay: 0.05, color: c.limeDeep },
] as const;

const logo = (name: string) => staticFile(`logo/${name}.png`);

function cartPose(t: number) {
  const rev = easeOut(seg(t, cue.rev, cue.go - 0.06));
  const go = Math.pow(seg(t, cue.go, cue.go + 0.62), 2.3);
  const shaking = seg(t, cue.rev, cue.rev + 0.08) * (1 - seg(t, cue.go, cue.go + 0.06));
  return {
    x: -36 * rev + 860 * go + shaking * Math.sin(t * 130) * 1.6,
    y: -30 * Math.sin(Math.PI * seg(t, cue.hit, cue.hit + 0.32)),
    rotate:
      -3 * Math.sin(Math.PI * seg(t, cue.crouch, cue.click)) +
      5 * ring(t, cue.hit + 0.32, 26, 9) -
      13 * easeInOut(seg(t, cue.rev + 0.08, cue.go)) +
      9 * easeOut(seg(t, cue.go + 0.12, cue.go + 0.42)),
    squash: 0.1 * ring(t, cue.hit + 0.32, 30, 11) + 0.08 * ring(t, cue.capLand, 34, 12),
  };
}

function plugPose(t: number) {
  const look = seg(t, cue.wake, cue.crouch);
  const crouch = easeOut(seg(t, cue.crouch, cue.lunge));
  const lunge = seg(t, cue.lunge, cue.click);
  const reach = lunge * lunge * (3 - 2 * lunge);
  const sway = Math.sin(look * Math.PI * 3) * (1 - look * 0.6) * 17 * Math.min(1, look * 5);
  const pull = easeOut(seg(t, POP, POP + 0.19));
  const flutter = Math.sin((t - POP) * 45) * 9 * pull;
  const seated = mix(14 * crouch, -LIFT, reach) - 9 * ring(t, cue.click, 34, 10) * (1 - pull);
  return {
    x: mix(-4 * crouch * (1 - reach), cartPose(t).x - 92, pull),
    y: mix(seated, -6 + flutter, pull),
    rotate: mix(mix(sway - 5 * crouch, 10.5, reach), -78 + flutter * 0.8, pull),
    squash: 0.12 * crouch * (1 - seg(t, cue.lunge, cue.lunge + 0.05)) - 0.12 * Math.sin(Math.PI * lunge),
  };
}

function cable(t: number) {
  const cart = cartPose(t);
  const plug = plugPose(t);
  const a = (plug.rotate * Math.PI) / 180;
  const b = (cart.rotate * Math.PI) / 180;
  const x0 = PLUG_BASE.x + plug.x;
  const y0 = PLUG_BASE.y + plug.y;
  const ex = CABLE_END.x - PIVOT.x;
  const ey = CABLE_END.y - PIVOT.y;
  const x3 = PIVOT.x + ex * Math.cos(b) - ey * Math.sin(b) + cart.x;
  const y3 = PIVOT.y + ex * Math.sin(b) + ey * Math.cos(b) + cart.y;
  const extra = Math.max(0, Math.hypot(x3 - x0, y3 - y0) - 75);
  const k0 = 22 + extra * 0.42;
  const k1 = 45 + extra * 0.3;
  const dx = 0.18 * Math.cos(a) - 0.98 * Math.sin(a);
  const dy = 0.18 * Math.sin(a) + 0.98 * Math.cos(a);
  return `M${x0} ${y0}C${x0 + dx * k0} ${y0 + dy * k0} ${x3 - k1 * Math.cos(b)} ${y3 - k1 * Math.sin(b)} ${x3} ${y3}`;
}

/** Where the socket meets the plug, on screen. The lights spread from here. */
export function socketPoint(t: number, tall: boolean, width: number, height: number) {
  const S = tall ? 1.28 : 1.62;
  const rigWidth = 428 * S;
  const rigHeight = 338 * S;
  const x = tall ? width / 2 : width / 2 + 400 * (1 - easeInOut(seg(t, cue.click + 0.1, cue.hit + 0.55)));
  const y = tall ? 1180 : height / 2 + 20;
  return { x: x - rigWidth / 2 + COUPLER.x * S, y: y - rigHeight / 2 + COUPLER.bottom * S };
}

export function Rig({ t }: { t: number }) {
  const { width, height } = useVideoConfig();
  const tall = useTall();
  const S = tall ? 1.28 : 1.62;
  const rigWidth = 428 * S;
  const rigHeight = 338 * S;
  const at = (left: number, top: number, w: number, h: number): CSSProperties => ({
    position: 'absolute',
    left: left * S,
    top: top * S,
    width: w * S,
    height: h * S,
  });
  const body: CSSProperties = {
    position: 'absolute',
    inset: 0,
    transformOrigin: `${PIVOT.x * S}px ${PIVOT.y * S}px`,
  };

  const cart = cartPose(t);
  const late = cartPose(t - 0.085 * seg(t, cue.go, cue.go + 0.085));
  const plug = plugPose(t);
  const path = cable(t);

  const push = easeInOut(seg(t, cue.wake, cue.click)) * (1 - easeInOut(seg(t, cue.click + 0.1, cue.hit + 0.5)));
  const kick = ring(t, cue.click, 60, 14) * 12 + ring(t, cue.hit, 52, 9) * 15;
  const enter = 1 - easeOut(seg(t, cue.wake - 0.15, cue.wake + 0.35));

  const drop = easeOut(seg(t, cue.wake + 0.05, cue.wake + 0.42));
  const retreat = Math.pow(seg(t, POP + 0.02, POP + 0.26), 2);
  const couplerY = -560 * (1 - drop) - 700 * retreat + 14 * ring(t, cue.wake + 0.32, 22, 9) - 9 * S * ring(t, cue.click, 34, 10);
  const cordU = seg(t, cue.click - 0.04, cue.surge + 0.04);

  const plugLight = mix(0.62, 1, seg(t, cue.click, cue.click + 0.06));
  const cartLight = mix(0.42, 1, seg(t, cue.hit, cue.hit + 0.07));

  const capU = seg(t, cue.hit + 0.02, cue.capLand);
  const chase = easeOut(seg(t, cue.go + 0.02, cue.go + 0.22));
  const surge = seg(t, cue.surge, cue.hit + 0.03);
  const glowOn = easeOut(seg(t, cue.hit, cue.hit + 0.16)) * (1 - seg(t, cue.go, cue.go + 0.2));
  const shock = seg(t, cue.click, cue.click + 0.45);
  const sparkStart = t >= POP ? POP : cue.click;
  const sparkU = seg(t, sparkStart, sparkStart + 0.4);

  const x = tall ? width / 2 : width / 2 + 400 * (1 - easeInOut(seg(t, cue.click + 0.1, cue.hit + 0.55)));
  const y = tall ? 1180 : height / 2 + 20;

  return (
    <div
      style={{
        position: 'absolute',
        left: x - rigWidth / 2,
        top: y - rigHeight / 2,
        width: rigWidth,
        height: rigHeight,
        transform: `translate(${kick}px, ${kick * 0.6 + 60 * push + 700 * enter}px) scale(${1 + 0.16 * push + 0.05 * ring(t, cue.hit, 14, 7)})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 230 * S - 600,
          top: 135 * S - 600,
          width: 1200,
          height: 1200,
          opacity: glowOn * (0.72 + 0.6 * ring(t, cue.hit, 9, 5)),
          transform: `scale(${mix(0.35, 1, overshoot(seg(t, cue.hit, cue.hit + 0.36)))})`,
          background:
            'radial-gradient(circle, rgba(217,255,160,.5) 0%, rgba(124,92,255,.3) 38%, rgba(91,51,238,0) 70%)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: COUPLER.x * S - 7,
          top: (COUPLER.bottom - COUPLER.height + 6) * S - TAIL,
          width: 14,
          height: TAIL,
          overflow: 'hidden',
          background: '#4F1BC8',
          filter: `brightness(${plugLight})`,
          transform: `translateY(${couplerY - 700 * enter}px)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: 14,
            height: 200,
            top: mix(TAIL * 0.3, TAIL, cordU) - 100,
            opacity: cordU > 0 && cordU < 1 ? 1 : 0,
            background: '#EDFFC2',
          }}
        />
      </div>

      {streaks.map((s) => {
        const u = seg(t, cue.go + s.delay, cue.go + s.delay + 0.16);
        return (
          <div
            key={s.y}
            style={{
              position: 'absolute',
              left: 0,
              top: s.y * S,
              width: s.width * (S / 1.62),
              height: 9,
              borderRadius: 5,
              background: s.color,
              opacity: u * 0.9,
              transform: `translateX(${(cartPose(t - s.delay * 0.5).x + 110) * S - s.width * (S / 1.62)}px) scaleX(${u})`,
            }}
          />
        );
      })}

      <svg
        width={rigWidth}
        height={rigHeight}
        viewBox="0 0 428 338"
        style={{ position: 'absolute', overflow: 'visible', filter: `brightness(${plugLight})` }}
        fill="none"
        strokeLinecap="round"
      >
        <path d={path} stroke="#3B12A0" strokeWidth={13} transform="translate(0 1)" />
        <path d={path} stroke="#4F1BC8" strokeWidth={9} />
        <path d={path} stroke="#7331EE" strokeWidth={3.5} transform="translate(1 -2)" />
        {surge > 0 && surge < 1 ? (
          <>
            <path d={path} pathLength={1} stroke={c.lime} strokeOpacity={0.4} strokeWidth={28} strokeDasharray="0.4 2" strokeDashoffset={0.4 - surge * 1.4} />
            <path d={path} pathLength={1} stroke="#EDFFC2" strokeWidth={9} strokeDasharray="0.4 2" strokeDashoffset={0.4 - surge * 1.4} />
          </>
        ) : null}
      </svg>

      <div
        style={{
          ...body,
          filter: `brightness(${cartLight})`,
          transform: `translate(${cart.x * S}px, ${cart.y * S}px) rotate(${cart.rotate}deg) scale(${1 + cart.squash * 0.6}, ${1 - cart.squash})`,
        }}
      >
        <Img src={logo('wheelBack')} style={at(176, 218, 44, 42)} />
        <Img src={logo('wheelFront')} style={at(260, 212, 45, 44)} />
        <Img src={logo('cart')} style={at(140, 81, 200, 139)} />
      </div>
      <div
        style={{
          ...body,
          filter: `brightness(${cartLight})`,
          transform: `translate(${late.x * S}px, ${late.y * S}px) rotate(${late.rotate}deg) scaleY(${1 - late.squash})`,
        }}
      >
        <Img
          src={logo('cap')}
          style={{
            ...at(150, 1, 169, 119),
            transformOrigin: `${88 * S}px ${50 * S}px`,
            transform: `translate(${-10 * chase * S}px, ${(-190 * 4 * capU * (1 - capU) * 0.9 - 46 * chase) * S}px) rotate(${360 * easeInOut(capU) - 24 * chase}deg)`,
          }}
        />
      </div>

      <Img
        src={logo('plug')}
        style={{
          ...at(59, 58, 67, 98),
          filter: `brightness(${plugLight})`,
          transformOrigin: `${(PLUG_BASE.x - 59) * S}px ${(PLUG_BASE.y - 58) * S}px`,
          transform: `translate(${plug.x * S}px, ${plug.y * S}px) rotate(${plug.rotate}deg) scale(${1 + plug.squash}, ${1 - plug.squash})`,
        }}
      />

      <svg
        viewBox="0 0 68 60"
        style={{
          ...at(COUPLER.x - COUPLER.width / 2, COUPLER.bottom - COUPLER.height, COUPLER.width, COUPLER.height),
          filter: `brightness(${plugLight})`,
          transform: `translateY(${couplerY - 700 * enter}px)`,
        }}
      >
        <defs>
          <linearGradient id="socket" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#8154FF" />
            <stop offset="0.45" stopColor="#5B2BE0" />
            <stop offset="1" stopColor="#35109A" />
          </linearGradient>
        </defs>
        <rect fill="#3A12A6" height={16} rx={5} width={24} x={22} y={0} />
        <path d="M14 10H54Q66 10 66 24V52Q66 60 58 60H10Q2 60 2 52V24Q2 10 14 10Z" fill="url(#socket)" />
        <path d="M10 26Q10 17 18 17" fill="none" stroke="#B79DFF" strokeLinecap="round" strokeWidth={3} />
        <rect fill="#240A72" height={8} rx={4} width={44} x={12} y={38} />
        <rect fill={c.lime} height={8} rx={4} width={44} x={12} y={38} opacity={seg(t, cue.click, cue.click + 0.05)} />
      </svg>

      <div style={{ position: 'absolute', left: COUPLER.x * S, top: COUPLER.bottom * S }}>
        <div
          style={{
            position: 'absolute',
            left: -170,
            top: -170,
            width: 340,
            height: 340,
            borderRadius: '50%',
            border: `8px solid ${c.violet}`,
            opacity: shock > 0 && shock < 1 ? 0.8 * (1 - shock) : 0,
            transform: `scale(${mix(0.2, 1.7, easeOut(shock))})`,
          }}
        />
        {sparks.map(([angle, distance, size]) => {
          const rad = (angle * Math.PI) / 180;
          const go = easeOut(sparkU) * distance;
          return (
            <div
              key={angle}
              style={{
                position: 'absolute',
                left: -size / 2,
                width: size,
                height: size * 2.8,
                borderRadius: size,
                background: c.limeDeep,
                opacity: sparkU > 0 ? 1 - sparkU * sparkU : 0,
                transform: `translate(${Math.cos(rad) * go}px, ${Math.sin(rad) * go + 80 * sparkU * sparkU}px) rotate(${angle + 90}deg) scaleY(${mix(1.4, 0.3, sparkU)})`,
              }}
            />
          );
        })}
      </div>

      {letters.map(([l, r], i) => {
        const start = cue.hit + 0.08 + i * 0.05;
        const hop = Math.sin(Math.PI * seg(t, start, start + 0.24));
        const swept = easeIn2(seg(t, cue.go + 0.14 + i * 0.012, cue.go + 0.6 + i * 0.012));
        return (
          <div
            key={l}
            style={{
              ...at(l - 0.5, 272, r - l + 2, 66),
              overflow: 'hidden',
              opacity: seg(t, start, start + 0.09),
              transform: `translate(${swept * (1500 + i * 150)}px, ${-22 * hop - Math.abs(Math.sin(swept * 9 + i)) * 70 * swept}px) rotate(${swept * (40 + 40 * Math.sin(i * 1.7))}deg) scale(${1 + 0.12 * hop})`,
            }}
          >
            <Img
              src={logo('word')}
              style={{ position: 'absolute', maxWidth: 'none', left: -(l - 0.5) * S, top: 0, width: 428 * S, height: 66 * S }}
            />
          </div>
        );
      })}
    </div>
  );
}

const easeIn2 = (u: number) => u * u * (1.6 - 0.6 * u);
