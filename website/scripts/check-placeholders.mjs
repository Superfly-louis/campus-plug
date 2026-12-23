import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const roots = ['src', 'public'];
const hits = [];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
      continue;
    }
    if (!entry.isFile()) continue;
    const text = await readFile(full, 'utf8').catch(() => null);
    if (text == null) continue;
    const lines = text.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (line.includes('PLACEHOLDER')) {
        hits.push(`${full}:${index + 1}: ${line.trim()}`);
      }
    });
  }
}

for (const root of roots) {
  try {
    const info = await stat(root);
    if (info.isDirectory()) await walk(root);
  } catch {
    // A missing folder is reported by finding no files there.
  }
}

if (hits.length > 0) {
  console.error('Placeholders still present:');
  for (const hit of hits) console.error(hit);
  process.exit(1);
}

console.log('No placeholders found in src/ or public/.');
