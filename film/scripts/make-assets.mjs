/**
 * Builds the film's artwork from files already in the repo.
 *
 * The app's splash parts are cut from a 428px logo, which is too small for
 * 1080p. splash-icon.png is the same drawing about three times larger, so the
 * small parts are used as stencils to cut it into large ones.
 */
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'film/public');
const from = (...parts) => path.join(root, ...parts);

/** Rough size of splash-icon.png against logo.png. Each part is then fitted by colour. */
const K = 2.97;
const big = await sharp(from('assets/images/splash-icon.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = big.info.width;
const H = big.info.height;

async function placed(file, fit) {
  const w = Math.round(fit.w);
  const h = Math.round(fit.h);
  const art = await sharp(from('assets/splash', file)).resize(w, h, { fit: 'fill', kernel: 'cubic' }).ensureAlpha().raw().toBuffer();
  const canvas = new Uint8ClampedArray(W * H * 4);
  const x0 = Math.round(fit.x);
  const y0 = Math.round(fit.y);
  for (let y = 0; y < h; y++) {
    const cy = y + y0;
    if (cy < 0 || cy >= H) continue;
    for (let x = 0; x < w; x++) {
      const cx = x + x0;
      if (cx < 0 || cx >= W) continue;
      const s = (y * w + x) * 4;
      const d = (cy * W + cx) * 4;
      canvas[d] = art[s];
      canvas[d + 1] = art[s + 1];
      canvas[d + 2] = art[s + 2];
      canvas[d + 3] = art[s + 3];
    }
  }
  return canvas;
}

const parts = {
  cap: ['cap.png', 150, 1, 169, 119],
  cart: ['cart.png', 140, 81, 200, 139],
  plug: ['plug.png', 59, 58, 67, 98],
  wheelBack: ['wheel-back.png', 176, 218, 44, 42],
  wheelFront: ['wheel-front.png', 260, 212, 45, 44],
};

/** Mean colour error of one small part against the big art at a given fit. */
async function error(name, f) {
  const [file] = parts[name];
  const c = await placed(file, f);
  let sum = 0;
  let count = 0;
  for (let i = 0; i < W * H; i += 5) {
    const a = c[i * 4 + 3];
    if (a < 128) continue;
    sum += Math.abs(c[i * 4] - big.data[i * 3]) + Math.abs(c[i * 4 + 1] - big.data[i * 3 + 1]) + Math.abs(c[i * 4 + 2] - big.data[i * 3 + 2]);
    count++;
  }
  return sum / count;
}

const layers = {};
for (const [name, [file, l, t, w, h]] of Object.entries(parts)) {
  // The two drawings differ by a pixel or two from part to part, so each is fitted alone.
  let fit = { x: l * K + 59 - 59 * K, y: t * K + 131 - K, w: w * K, h: h * K };
  let best = await error(name, fit);
  for (const step of [6, 3, 1]) {
    let improved = true;
    while (improved) {
      improved = false;
      for (const key of ['x', 'y', 'w', 'h'])
        for (const d of [-step, step]) {
          const next = { ...fit, [key]: fit[key] + d };
          const e = await error(name, next);
          if (e < best - 1e-6) {
            fit = next;
            best = e;
            improved = true;
          }
        }
    }
  }
  console.log(name, fit, best.toFixed(1));
  layers[name] = { fit, rgba: await placed(file, fit) };
  const alpha = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) alpha[i] = layers[name].rgba[i * 4 + 3];
  layers[name].soft = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } }).blur(1.8).extractChannel(0).raw().toBuffer();
}

const clamp = (v) => Math.max(0, Math.min(1, v));
const raw = { width: W, height: H, channels: 4 };

/** A mask blurred by `sigma`, for growing or shrinking an edge. */
async function blurred(mask, sigma) {
  return sharp(Buffer.from(mask), { raw: { width: W, height: H, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
}

for (const name of Object.keys(parts)) {
  layers[name].near = await blurred(layers[name].soft.map((a) => (a > 100 ? 255 : 0)), 5);
}

await mkdir(path.join(out, 'logo'), { recursive: true });
for (const [name, [, , , w, h]] of Object.entries(parts)) {
  const { rgba: small, soft, near, fit } = layers[name];
  const others = Object.keys(parts).filter((other) => other !== name && !(name === 'plug'));
  const mask = new Uint8Array(W * H);
  const color = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    if (near[i] < 12) continue;
    const r = big.data[i * 3];
    const g = big.data[i * 3 + 1];
    const b = big.data[i * 3 + 2];
    // The big drawing sits on white, so ink is whatever is far from white. The floor drops its soft shadow.
    const keyed = clamp((255 - Math.min(r, g, b) - 62) / 80);
    // Wheels always use the stencil too, because the shadow is darkest right under them.
    const overlap = name.startsWith('wheel') || others.some((other) => layers[other].near[i] > 60);
    const covered = (name === 'cart' && layers.cap.near[i] > 40) || (name.startsWith('wheel') && layers.cart.near[i] > 100);
    const alpha = overlap ? Math.min(covered ? 1 : keyed, clamp((soft[i] / 255 - 0.5) * 4 + 0.5)) : keyed;
    mask[i] = Math.round(alpha * 255);
    const useSmall = covered && small[i * 4 + 3] > 200;
    color[i * 4] = useSmall ? small[i * 4] : r;
    color[i * 4 + 1] = useSmall ? small[i * 4 + 1] : g;
    color[i * 4 + 2] = useSmall ? small[i * 4 + 2] : b;
  }
  // Rim pixels are mixed with white, so they borrow the colour of the ink just inside.
  const inner = await blurred(mask, 1.6);
  const solid = Buffer.from(color);
  for (let i = 0; i < W * H; i++) solid[i * 4 + 3] = inner[i] > 246 ? 255 : 0;
  const spread = await sharp(solid, { raw }).blur(3).raw().toBuffer();
  const rgba = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    if (mask[i] === 0) continue;
    const source = inner[i] > 246 || spread[i * 4 + 3] < 3 ? color : spread;
    rgba[i * 4] = source[i * 4];
    rgba[i * 4 + 1] = source[i * 4 + 1];
    rgba[i * 4 + 2] = source[i * 4 + 2];
    rgba[i * 4 + 3] = mask[i];
  }
  // Every part keeps its logo.png box times three, so the splash coordinates still apply.
  const box = { left: Math.round(fit.x), top: Math.round(fit.y), width: Math.round(fit.w), height: Math.round(fit.h) };
  await sharp(rgba, { raw })
    .extract(box)
    .resize(w * 3, h * 3, { fit: 'fill' })
    .png()
    .toFile(path.join(out, 'logo', `${name}.png`));
}
/** The wordmark only exists small. Enlarge it, then re-cut the edge. */
{
  const scale = 5;
  const meta = await sharp(from('assets/splash/word.png')).metadata();
  const { data, info } = await sharp(from('assets/splash/word.png'))
    .ensureAlpha()
    .resize(meta.width * scale, meta.height * scale, { kernel: 'cubic' })
    .blur(3.2)
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) {
    data[i] = Math.round(Math.max(0, Math.min(1, (data[i] / 255 - 0.5) * 6 + 0.5)) * 255);
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(path.join(out, 'logo/word.png'));
  console.log('word', info.width, info.height);
}

await mkdir(path.join(out, 'photos'), { recursive: true });
for (const name of ['cat-food', 'cat-fashion', 'cat-services', 'cat-electronics', 'cat-study', 'vendors', 'pay-cod']) {
  await copyFile(from('website/src/assets/images', `${name}.jpg`), path.join(out, 'photos', `${name}.jpg`));
}
await copyFile(from('assets/illustrations/promo-food.jpg'), path.join(out, 'photos/promo-food.jpg'));
await copyFile(from('website/src/assets/iphone-frame.png'), path.join(out, 'iphone-frame.png'));

await mkdir(path.join(out, 'fonts'), { recursive: true });
const google = from('node_modules/@expo-google-fonts');
for (const [file, folder] of [
  ['DMSans_400Regular', 'dm-sans/400Regular'],
  ['DMSans_500Medium', 'dm-sans/500Medium'],
  ['DMSans_600SemiBold', 'dm-sans/600SemiBold'],
  ['PlusJakartaSans_600SemiBold', 'plus-jakarta-sans/600SemiBold'],
  ['PlusJakartaSans_700Bold', 'plus-jakarta-sans/700Bold'],
  ['PlusJakartaSans_800ExtraBold', 'plus-jakarta-sans/800ExtraBold'],
]) {
  await copyFile(path.join(google, folder, `${file}.ttf`), path.join(out, 'fonts', `${file}.ttf`));
}
await copyFile(
  from('website/node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2'),
  path.join(out, 'fonts/anybody.woff2'),
);
console.log('done');
