import type { CSSProperties, ReactNode } from 'react';

import { font } from './brand';
import { easeIn, expoOut, mix, seg } from './motion';

type PowerTextProps = {
  t: number;
  from: number;
  to?: number;
  children: ReactNode;
  size: number;
  color: string;
  /** Colour before the power reaches it. */
  off?: string;
  /** Skip the flicker, for lines that are never switched on. */
  dead?: boolean;
  wide?: number;
  style?: CSSProperties;
};

/** The website's headline move: squeezed and dark, then the line stretches out and switches on. */
export function PowerText({ t, from, to = Infinity, children, size, color, off = color, dead = false, wide = 118, style }: PowerTextProps) {
  if (t < from || t > to + 0.2) return null;
  const open = expoOut(seg(t, from, from + 0.6));
  const shut = to === Infinity ? 0 : easeIn(seg(t, to, to + 0.2));
  const u = seg(t, from + 0.08, from + 0.34);
  const lit = dead || (u > 0.25 && u < 0.45) || u > 0.65;
  return (
    <div
      style={{
        fontFamily: font.display,
        fontSize: size,
        lineHeight: 1,
        letterSpacing: '-0.02em',
        whiteSpace: 'nowrap',
        color: lit ? color : off,
        opacity: Math.min(seg(t, from, from + 0.07), 1 - shut),
        fontVariationSettings: `'wght' 850, 'wdth' ${mix(50, wide, open) - (wide - 50) * shut}`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Note({ t, from, to = Infinity, children, color, size = 40, style }: Omit<PowerTextProps, 'size' | 'off' | 'dead' | 'wide'> & { size?: number }) {
  if (t < from || t > to + 0.2) return null;
  const rise = expoOut(seg(t, from, from + 0.6));
  return (
    <div
      style={{
        fontFamily: font.dm,
        fontWeight: 500,
        fontSize: size,
        lineHeight: 1.3,
        color,
        opacity: Math.min(rise, 1 - seg(t, to, to + 0.15)),
        transform: `translateY(${(1 - rise) * 34}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
