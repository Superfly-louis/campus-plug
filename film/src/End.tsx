import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';

import { c } from './brand';
import { cue } from './cues';
import { useTall } from './layout';
import { easeIn, easeOut, expoOut, mix, overshoot, ring, seg } from './motion';
import { Wipe } from './Journey';
import { Skyline } from './Power';
import { Note, PowerText } from './Type';

const logo = (name: string) => staticFile(`logo/${name}.png`);

/** The cart rolls home, the cap lands, and the line switches on. */
export function End({ t }: { t: number }) {
  const { width } = useVideoConfig();
  const tall = useTall();
  if (t < cue.end - 0.25) return null;
  const S = tall ? 1.28 : 1.2;
  const left = width / 2 - (428 * S) / 2;
  const top = tall ? 280 : 62;
  const at = (x: number, y: number, w: number, h: number) =>
    ({ position: 'absolute', left: x * S, top: y * S, width: w * S, height: h * S }) as const;
  const roll = expoOut(seg(t, cue.end + 0.16, cue.end + 0.95));
  const x = -1500 * (1 - roll);
  const brake = 9 * ring(t, cue.end + 0.5, 15, 5);
  const cap = seg(t, cue.end + 0.45, cue.endCap);
  const squash = 0.09 * ring(t, cue.endCap, 32, 10);
  const word = expoOut(seg(t, cue.end + 0.5, cue.end + 1));
  const pulse = seg(t, cue.endLine - 0.35, cue.endLine + 0.1);
  const cable = 'M102 150C110 192 130 196 168 184';
  const breathe = 1 + 0.012 * seg(t, cue.endLine, 27);

  return (
    <AbsoluteFill>
      <Wipe at={cue.end - 0.22} bands={[c.lime, c.violet]} fill={c.white} t={t} />
      <Skyline day={1} litAt={cue.endLine} rise={easeOut(seg(t, cue.end + 0.35, cue.end + 1))} t={t} />
      <AbsoluteFill style={{ transform: `scale(${breathe})` }}>
        <div
          style={{
            position: 'absolute',
            left,
            top,
            width: 428 * S,
            height: 338 * S,
            transform: `translateX(${x}px)`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transformOrigin: `${198 * S}px ${255 * S}px`,
              transform: `rotate(${brake}deg) scale(${1 + squash * 0.6}, ${1 - squash})`,
            }}
          >
            <svg viewBox="0 0 428 338" width={428 * S} height={338 * S} fill="none" strokeLinecap="round" style={{ position: 'absolute', overflow: 'visible' }}>
              <path d={cable} stroke="#3B12A0" strokeWidth={13} transform="translate(0 1)" />
              <path d={cable} stroke="#4F1BC8" strokeWidth={9} />
              <path d={cable} stroke="#7331EE" strokeWidth={3.5} transform="translate(1 -2)" />
              {pulse > 0 && pulse < 1 ? (
                <path d={cable} pathLength={1} stroke="#EDFFC2" strokeWidth={9} strokeDasharray="0.4 2" strokeDashoffset={0.4 - pulse * 1.4} />
              ) : null}
            </svg>
            <Img src={logo('wheelBack')} style={at(176, 218, 44, 42)} />
            <Img src={logo('wheelFront')} style={at(260, 212, 45, 44)} />
            <Img src={logo('cart')} style={at(140, 81, 200, 139)} />
            <Img src={logo('plug')} style={at(59, 58, 67, 98)} />
            <Img
              src={logo('cap')}
              style={{
                ...at(150, 1, 169, 119),
                opacity: cap > 0 ? 1 : 0,
                transform: `translateY(${-520 * (1 - easeIn(cap))}px) rotate(${-200 * (1 - easeOut(cap))}deg)`,
              }}
            />
          </div>
        </div>
        <Img
          src={logo('word')}
          style={{
            position: 'absolute',
            left,
            top: top + 272 * S,
            width: 428 * S,
            height: 66 * S,
            opacity: seg(word, 0, 0.4),
            transform: `translateY(${(1 - word) * 60}px) scale(${mix(0.8, 1, overshoot(seg(t, cue.end + 0.5, cue.end + 0.9)))})`,
          }}
        />
        <div style={{ position: 'absolute', left: 0, right: 0, top: tall ? 820 : 510, display: 'grid', justifyItems: 'center' }}>
          <PowerText color={c.text} from={cue.endLine - 0.25} size={tall ? 84 : 112} t={t} wide={114} dead>
            Your campus,
          </PowerText>
          <PowerText color={c.violet} from={cue.endLine} off={c.border} size={tall ? 84 : 112} t={t} wide={114}>
            plugged in.
          </PowerText>
        </div>
        <Note
          color={c.muted}
          from={cue.endNote}
          size={tall ? 32 : 36}
          style={{ position: 'absolute', left: 48, right: 48, top: tall ? 1060 : 758, textAlign: 'center' }}
          t={t}
        >
          Coming to Android and iPhone.
          <br />
          <span style={{ color: c.violet, fontWeight: 600 }}>campusplug.it.com</span>
        </Note>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
