/** Contact sheet of a rendered draft: node scripts/sheet.mjs <video> <out.png> <columns> <seconds...> */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const [video, out, columns, ...times] = process.argv.slice(2);
const dir = mkdtempSync(path.join(tmpdir(), 'sheet-'));
const cols = Number(columns);
const probe = execFileSync('npx', ['remotion', 'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', `"${video}"`], { shell: true, encoding: 'utf8' });
const [vw, vh] = probe.trim().split(',').map(Number);
const w = Math.floor((vw > vh ? 1920 : 1080) / cols);
const h = Math.round((w * vh) / vw);
const tiles = times.map((t, i) => {
  const file = path.join(dir, `${i}.png`);
  execFileSync('npx', ['remotion', 'ffmpeg', '-loglevel', 'error', '-ss', t, '-i', `"${video}"`, '-frames:v', '1', '-vf', `scale=${w}:${h}`, `"${file}"`], { shell: true, stdio: ['ignore', 'ignore', 'pipe'] });
  return { file, t };
});
const rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: w * cols, height: h * rows, channels: 3, background: '#888' } })
  .composite(
    await Promise.all(
      tiles.map(async ({ file, t }, i) => ({
        input: await sharp(file)
          .composite([{ input: Buffer.from(`<svg width="70" height="24"><rect width="70" height="24" fill="#000"/><text x="6" y="17" font-size="15" font-family="Arial" fill="#fff">${t}s</text></svg>`), left: 0, top: 0 }])
          .toBuffer(),
        left: (i % cols) * w,
        top: Math.floor(i / cols) * h,
      })),
    ),
  )
  .png()
  .toFile(out);
rmSync(dir, { recursive: true, force: true });
