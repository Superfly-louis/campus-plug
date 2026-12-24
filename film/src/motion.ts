export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
export const expoOut = (u: number) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
export const easeIn = (u: number) => u * u * u;
export const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

export function overshoot(u: number, k = 1.9) {
  return 1 + (k + 1) * Math.pow(u - 1, 3) + k * Math.pow(u - 1, 2);
}

/** Damped wobble that starts at zero, for impacts. Time in seconds. */
export function ring(t: number, start: number, speed: number, decay: number) {
  if (t <= start) return 0;
  const d = t - start;
  return Math.exp(-decay * d) * Math.sin(speed * d);
}

/** Pressed-in amount for a tap: 0, dips to 1, back to 0. */
export const press = (t: number, at: number) => Math.sin(Math.PI * seg(t, at - 0.09, at + 0.16));

type Key<T> = T & { t: number };

/** Moves between poses. Each key says when its pose is reached and how long the move takes. */
export function poses<T extends Record<string, number>>(t: number, keys: readonly (Key<T> & { move: number })[]) {
  let current = { ...keys[0]! } as Record<string, number>;
  for (const key of keys.slice(1)) {
    const u = easeInOut(seg(t, key.t - key.move, key.t));
    if (u === 0) break;
    const next: Record<string, number> = {};
    for (const name of Object.keys(current)) next[name] = mix(current[name]!, (key as Record<string, number>)[name]!, u);
    current = next;
  }
  return current as T;
}

const hex = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
export function blend(a: string, b: string, u: number) {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(mix(v, y[i]!, u))).join(',')})`;
}
