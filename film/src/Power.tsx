import { AbsoluteFill, staticFile, useVideoConfig } from 'remotion';

import { c, font } from './brand';
import { cue } from './cues';
import { useTall } from './layout';
import { blend, easeOut, expoOut, mix, ring, seg } from './motion';
import { Rig, socketPoint } from './Rig';
import { PowerText } from './Type';

const words = [
  { text: 'Lunch.', size: 390, tall: 168, photo: 'promo-food', zoom: '125%', position: '92% 58%' },
  { text: 'Outfits.', size: 335, tall: 148, photo: 'cat-fashion', zoom: 'cover', position: '50% 40%' },
  { text: 'Braids.', size: 350, tall: 156, photo: 'cat-services', zoom: 'cover', position: '50% 45%' },
  { text: 'Textbooks.', size: 238, tall: 92, photo: 'cat-study', zoom: 'cover', position: '50% 40%' },
] as const;

/** One word per hit, with the thing itself showing faintly through unlit letters. */
function Word({ t, index }: { t: number; index: number }) {
  const tall = useTall();
  const from = cue.words[index]!;
  const to = cue.words[index + 1] ?? cue.campus;
  if (t < from || t >= to) return null;
  const word = words[index]!;
  const open = expoOut(seg(t, from, from + 0.4));
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div
        style={{
          padding: tall ? '24px 28px' : '40px 60px',
          fontFamily: font.display,
          fontSize: tall ? word.tall : word.size,
          lineHeight: 1,
          letterSpacing: '-0.03em',
          whiteSpace: 'nowrap',
          fontVariationSettings: `'wght' 900, 'wdth' ${mix(50, 122, open)}`,
          backgroundImage: `linear-gradient(rgba(104,78,214,.42), rgba(70,46,170,.42)), url(${staticFile(`photos/${word.photo}.jpg`)})`,
          backgroundSize: `cover, ${word.zoom}`,
          backgroundPosition: word.position,
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          color: 'transparent',
          transform: `scale(${mix(1, 1.05, seg(t, from, to))}) translateY(${tall ? -180 : -60}px)`,
        }}
      >
        {word.text}
      </div>
    </AbsoluteFill>
  );
}

const block = [
  { left: -3, width: 17, height: 74, cols: 3, rows: 4, order: 3, tank: false },
  { left: 12, width: 13, height: 116, cols: 2, rows: 7, order: 1, tank: true },
  { left: 27, width: 21, height: 58, cols: 5, rows: 3, order: 0, tank: false },
  { left: 46, width: 14, height: 96, cols: 3, rows: 6, order: 2, tank: false },
  { left: 62, width: 18, height: 66, cols: 4, rows: 3, order: 1, tank: true },
  { left: 78, width: 12, height: 128, cols: 2, rows: 8, order: 3, tank: false },
  { left: 91, width: 14, height: 82, cols: 3, rows: 5, order: 4, tank: false },
] as const;
const buildings = [0, 1, 2].flatMap((n) => block.map((b, i) => ({ ...b, key: n * 10 + i, x: (b.left + n * 109) / 3.2, w: b.width / 3.2, order: (b.order + n * 2) % 6 })));

type SkylineProps = { t: number; day: number; litAt: number; rise: number; sink?: number };

export function Skyline({ t, day, litAt, rise, sink = 0 }: SkylineProps) {
  const tall = useTall();
  const wall = blend(c.nightBuilding, '#E6E0FC', day);
  const pane = blend('#221650', '#F7F4FF', day);
  const grow = tall ? 2.35 : 1.9;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 'auto 0 0 0',
        height: tall ? 380 : 300,
        transform: `translateY(${330 * (1 - rise) + 340 * sink - 12 * ring(t, litAt, 28, 9)}px)`,
      }}
    >
      {buildings.map((b) => {
        const start = litAt + 0.04 + b.order * 0.09;
        const u = seg(t, start, start + 0.22);
        const lit = u === 0 ? 0 : u < 0.3 ? 0.9 : u < 0.55 ? 0.15 : 1;
        return (
          <div
            key={b.key}
            style={{
              position: 'absolute',
              bottom: 24,
              left: `${b.x}%`,
              width: `${b.w}%`,
              height: b.height * grow,
              borderRadius: '8px 8px 0 0',
              background: wall,
            }}
          >
            {b.tank ? (
              <div style={{ position: 'absolute', top: -34, left: '18%', width: 32, height: 26, borderRadius: 7, background: wall, boxShadow: `6px 14px 0 -4px ${wall}, -6px 14px 0 -4px ${wall}` }} />
            ) : null}
            <div
              style={{
                position: 'absolute',
                inset: '16px 10px 16px',
                display: 'grid',
                gridTemplateColumns: `repeat(${b.cols}, 1fr)`,
                gridTemplateRows: `repeat(${b.rows}, 1fr)`,
                placeItems: 'center',
              }}
            >
              {Array.from({ length: b.cols * b.rows }, (_, cell) => {
                const on = (cell * 7 + b.order * 5 + b.cols) % 5 > 1;
                return (
                  <div
                    key={cell}
                    style={{
                      width: 12,
                      height: 14,
                      borderRadius: 2,
                      background: on && lit > 0 ? blendAlpha(pane, cell % 4 === 1 ? c.limeDeep : c.violet, lit) : pane,
                    }}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', inset: 'auto 0 0 0', height: 26, background: blend('#150C36', '#D9D0FA', day) }} />
    </div>
  );
}

const blendAlpha = (under: string, over: string, a: number) => `color-mix(in srgb, ${over} ${Math.round(a * 100)}%, ${under})`;

export function Power({ t }: { t: number }) {
  const { width, height } = useVideoConfig();
  const tall = useTall();
  if (t > cue.go + 1) return null;
  const socket = socketPoint(cue.click, tall, width, height);
  const flood = easeOut(seg(t, cue.click + 0.01, cue.click + 0.42)) * (tall ? 2600 : 2200);
  return (
    <AbsoluteFill style={{ background: c.night }}>
      {words.map((word, index) => (
        <Word key={word.text} index={index} t={t} />
      ))}
      <div
        style={
          tall
            ? { position: 'absolute', left: 72, right: 72, top: 280, textAlign: 'center' }
            : { position: 'absolute', left: 130, top: 250 }
        }
      >
        <PowerText dead t={t} from={cue.campus} size={tall ? 92 : 112} color={c.white} wide={112}>
          It&rsquo;s all<br />on campus.
        </PowerText>
        <PowerText dead t={t} from={cue.unplugged} size={tall ? 92 : 112} color="#7C6BC4" wide={112} style={{ marginTop: 24 }}>
          Just not
          <br />
          connected.
        </PowerText>
      </div>
      <AbsoluteFill style={{ background: c.white, clipPath: `circle(${flood}px at ${socket.x}px ${socket.y + 60}px)` }} />
      <Skyline
        day={seg(t, cue.click, cue.click + 0.25)}
        litAt={cue.hit}
        rise={easeOut(seg(t, -0.4, 0.9))}
        sink={Math.pow(seg(t, cue.go + 0.02, cue.go + 0.3), 2)}
        t={t}
      />
      {t > cue.wake - 0.15 ? <Rig t={t} /> : null}
    </AbsoluteFill>
  );
}
