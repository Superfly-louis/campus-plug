import { AbsoluteFill, Img, staticFile } from 'remotion';

import { c } from './brand';
import { cue } from './cues';
import { easeOut, expoOut, mix, poses, ring, seg } from './motion';
import { Screen, SCREEN } from './screens';
import { Note, PowerText } from './Type';

const FRAME = { width: 500, height: 1024 };
/** Size of the phone at scale 1. */
const PHONE = { height: 900, width: (900 * FRAME.width) / FRAME.height };
const k = PHONE.height / FRAME.height;
/** The glass inside iphone-frame.png, a hair larger so no gap shows at the edge. */
const GLASS = { left: 25 * k, top: 24 * k, width: 450 * k, height: 976 * k, radius: 64 * k };

const LEAN = 12;

type WipeProps = { t: number; at: number; fill: string; bands: readonly [string, string]; back?: boolean };

/** The splash's leaning panel, used for every change of scene. */
export function Wipe({ t, at, fill, bands, back = false }: WipeProps) {
  const u = seg(t, at, at + 0.62);
  if (u === 0) return null;
  const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const reach = 540 * Math.tan((LEAN * Math.PI) / 180) + 20;
  const edge = mix(-reach - 260, 1920 + reach + 20, eased);
  return (
    <AbsoluteFill style={{ transform: back ? 'scaleX(-1)' : undefined }}>
      <div
        style={{
          position: 'absolute',
          top: -1460,
          left: edge - 3600,
          width: 3600,
          height: 4000,
          background: fill,
          transformOrigin: '100% 50%',
          transform: `rotate(${LEAN}deg)`,
        }}
      >
        <div style={{ position: 'absolute', top: 0, left: '100%', width: 90, height: '100%', background: bands[0] }} />
        <div style={{ position: 'absolute', top: 0, left: 'calc(100% + 90px)', width: 130, height: '100%', background: bands[1] }} />
      </div>
    </AbsoluteFill>
  );
}

type Pose = { x: number; y: number; s: number; rx: number; ry: number; rz: number };

const keys: readonly (Pose & { t: number; move: number })[] = [
  { t: 0, move: 0, x: -520, y: 560, s: 0.95, rx: 0, ry: 38, rz: -10 },
  { t: cue.find + 0.95, move: 0.75, x: 1385, y: 512, s: 1.09, rx: 2, ry: -13, rz: 2 },
  { t: cue.chat, move: 2, x: 1375, y: 516, s: 1.13, rx: 2, ry: -8, rz: 1.5 },
  { t: cue.chat + 0.5, move: 0.62, x: 530, y: 850, s: 1.72, rx: 3, ry: 11, rz: -2 },
  { t: cue.order, move: 2.4, x: 540, y: 815, s: 1.78, rx: 2, ry: 7, rz: -1 },
  { t: cue.order + 0.5, move: 0.62, x: 1390, y: 330, s: 1.5, rx: -2, ry: -11, rz: 2 },
  { t: cue.tapPlace - 0.15, move: 1.2, x: 1380, y: 270, s: 1.56, rx: -2, ry: -7, rz: 1 },
  { t: cue.collect + 0.5, move: 0.62, x: 530, y: 860, s: 1.72, rx: 3, ry: 11, rz: -2 },
  { t: cue.sell - 0.1, move: 2.2, x: 540, y: 830, s: 1.78, rx: 2, ry: 6, rz: -1 },
  { t: cue.sell + 0.45, move: 0.5, x: 420, y: 1900, s: 1.4, rx: 0, ry: 20, rz: -16 },
];

function Phone({ t }: { t: number }) {
  const p = poses<Pose>(t, keys);
  const jolt = ring(t, cue.find + 0.42, 40, 10) * 8 + ring(t, cue.tapPlace, 40, 12) * 6 + ring(t, cue.completed, 36, 9) * 8;
  const charge = seg(t, cue.find + 0.42, cue.find + 1);
  const plugged = easeOut(seg(t, cue.find + 0.2, cue.find + 0.42));
  const cord = 'M221 60 C221 200 170 260 -40 300 S-900 330 -1700 260';
  return (
    <AbsoluteFill style={{ perspective: 2400, perspectiveOrigin: `${p.x}px 540px` }}>
      <div
        style={{
          position: 'absolute',
          left: p.x - PHONE.width / 2,
          top: p.y - PHONE.height / 2 + jolt,
          width: PHONE.width,
          height: PHONE.height,
          transform: `rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg) scale(${p.s})`,
        }}
      >
        <svg
          viewBox={`0 0 ${PHONE.width} 400`}
          width={PHONE.width}
          height={400}
          fill="none"
          strokeLinecap="round"
          style={{ position: 'absolute', left: 0, top: PHONE.height - 20 + 90 * (1 - plugged), overflow: 'visible' }}
        >
          <path d={cord} stroke="#2A0E86" strokeWidth={20} />
          <path d={cord} stroke="#7B4DFF" strokeWidth={12} />
          {charge > 0 && charge < 1 ? <path d={cord} pathLength={1} stroke="#EDFFC2" strokeWidth={14} strokeDasharray="0.12 2" strokeDashoffset={charge * 1.12 - 1} /> : null}
          <rect x={206} y={4} width={30} height={26} rx={5} fill="#C9BEFA" />
          <path d="M184 24H258Q266 24 266 34V46Q266 84 221 84Q176 84 176 46V34Q176 24 184 24Z" fill={c.lime} />
          <path d="M186 34H256" stroke="#E2FFB0" strokeWidth={5} />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 10,
            borderRadius: 74 * k,
            background: '#0B0B0F',
            boxShadow: '0 60px 110px rgba(14,4,60,.42), 0 20px 40px rgba(14,4,60,.3)',
          }}
        />
        <div style={{ position: 'absolute', left: GLASS.left, top: GLASS.top, width: GLASS.width, height: GLASS.height, borderRadius: GLASS.radius, overflow: 'hidden' }}>
          <div style={{ width: SCREEN.width, height: SCREEN.height, transformOrigin: '0 0', transform: `scale(${GLASS.width / SCREEN.width}, ${GLASS.height / SCREEN.height})` }}>
            <Screen t={t} />
          </div>
        </div>
        <Img src={staticFile('iphone-frame.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      </div>
    </AbsoluteFill>
  );
}

const left = { position: 'absolute', left: 130 } as const;
const right = { position: 'absolute', left: 1030 } as const;

export function Journey({ t }: { t: number }) {
  if (t < cue.find || t > cue.end + 0.8) return null;
  const out = 0.12;
  return (
    <AbsoluteFill>
      <Wipe at={cue.go + 0.12} bands={[c.lime, c.violetDeep]} fill={c.violet} t={t} />
      <Wipe at={cue.chat - 0.22} back bands={[c.white, c.violetDeep]} fill={c.lime} t={t} />
      <Wipe at={cue.order - 0.22} bands={[c.lime, c.violet]} fill={c.mist} t={t} />
      <Wipe at={cue.collect - 0.22} back bands={[c.lime, c.violetDeep]} fill={c.violet} t={t} />

      <PowerText color={c.white} from={cue.find + 0.55} off={c.violetDeep} size={236} style={{ ...left, top: 360 }} t={t} to={cue.chat - out}>
        Find it.
      </PowerText>
      <Note color={c.onVioletMuted} from={cue.find + 0.95} style={{ ...left, top: 640, width: 760 }} t={t} to={cue.chat - out}>
        Food, outfits, services, gadgets and books, all from your campus.
      </Note>

      <PowerText color={c.text} from={cue.chat + 0.2} off={c.limeDeep} size={148} style={{ ...right, top: 350 }} t={t} to={cue.order - out}>
        Chat
        <br />
        about it.
      </PowerText>
      <Note color="#33421A" from={cue.chat + 0.6} style={{ ...right, top: 690, width: 740 }} t={t} to={cue.order - out}>
        Ask the vendor anything and agree where to meet.
      </Note>

      <PowerText color={c.violet} from={cue.order + 0.2} off={c.border} size={210} style={{ ...left, top: 270 }} t={t} to={cue.collect - out}>
        Order
        <br />
        it.
      </PowerText>
      <Note color={c.muted} from={cue.order + 0.6} style={{ ...left, top: 740, width: 560 }} t={t} to={cue.collect - out}>
        Pay cash when you meet, or pay online.
      </Note>

      <PowerText color={c.lime} from={cue.collect + 0.2} off={c.violetDeep} size={170} style={{ ...right, top: 330 }} t={t} to={cue.sell - out}>
        Go and
        <br />
        get it.
      </PowerText>
      <Note color={c.onVioletMuted} from={cue.collect + 0.6} style={{ ...right, top: 716, width: 600 }} t={t} to={cue.sell - out}>
        You always know where your order stands.
      </Note>

      <Sell t={t} />
      {t < cue.sell + 0.5 ? <Phone t={t} /> : null}
    </AbsoluteFill>
  );
}

const shutters = [
  { photo: 'cat-services', position: '50% 50%' },
  { photo: 'vendors', position: '78% 50%' },
  { photo: 'cat-food', position: '62% 50%' },
  { photo: 'cat-fashion', position: '62% 50%' },
] as const;

/** Four leaning windows drop in on the beat, then the pitch to vendors. */
function Sell({ t }: { t: number }) {
  if (t < cue.sell - 0.25) return null;
  const width = 262;
  const skew = Math.tan((LEAN * Math.PI) / 180);
  return (
    <AbsoluteFill>
      <Wipe at={cue.sell - 0.22} back bands={[c.white, c.violet]} fill={c.lime} t={t} />
      {shutters.map((item, i) => {
        const u = expoOut(seg(t, cue.shutters[i]!, cue.shutters[i]! + 0.6));
        if (u === 0) return null;
        const fromTop = i % 2 === 0;
        return (
          <div
            key={item.photo}
            style={{
              position: 'absolute',
              left: 935 + i * (width + 12),
              top: 0,
              width,
              height: 1080,
              overflow: 'hidden',
              transform: `translateY(${(1 - u) * (fromTop ? -1120 : 1120)}px) skewX(${-LEAN}deg)`,
            }}
          >
            <Img
              src={staticFile(`photos/${item.photo}.jpg`)}
              style={{
                position: 'absolute',
                left: -(1080 * skew) / 2 - 20,
                top: 0,
                width: width + 1080 * skew + 40,
                height: 1080,
                objectFit: 'cover',
                objectPosition: item.position,
                transform: `skewX(${LEAN}deg) scale(${mix(1.16, 1.04, seg(t, cue.shutters[i]!, cue.end))})`,
              }}
            />
          </div>
        );
      })}
      <PowerText color={c.text} from={cue.sell + 0.35} off={c.limeDeep} size={106} style={{ ...left, top: 340 }} t={t} wide={104}>
        Turn your
        <br />
        side hustle
        <br />
        into a shop.
      </PowerText>
      <Note color="#33421A" from={cue.sell + 0.95} size={38} style={{ ...left, top: 700, width: 640 }} t={t}>
        Apply, get approved, start selling.
      </Note>
    </AbsoluteFill>
  );
}
