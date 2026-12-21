/* Prepares photos for the web and decides which background each one needs. */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const MAX_SIDE = 1600;
const MAX_BYTES = 450 * 1024;
const DARK_CUTOUT = 115; // average brightness (0-255) under which a cut-out needs a light background

/** Cut-outs have transparent pixels. Dark ones go on ivory, light ones on charcoal; anything else fills the frame. */
export async function classify(input) {
  const { data, info } = await sharp(input).resize(160, 160, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let solid = 0, light = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] <= 128) continue;
    solid++;
    light += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  if (solid / (info.width * info.height) > 0.98) return 'is-photo';
  return solid && light / solid < DARK_CUTOUT ? 'is-light' : 'is-dark';
}

/** Copies web-ready files as they are; rotates, shrinks and converts the rest to WebP (JPEG for link previews). */
export async function publishImage(root, out, src, { share = false } = {}) {
  const from = path.join(root, src);
  const buffer = await readFile(from);
  const ext = path.extname(src).toLowerCase();
  const write = async (name, content) => { const to = path.join(out, name); await mkdir(path.dirname(to), { recursive: true }); await writeFile(to, content); return name; };
  if (ext === '.svg') return { path: await write(src, buffer), style: 'is-dark' };

  const meta = await sharp(buffer).metadata();
  const { size } = await stat(from);
  const heavy = Math.max(meta.width, meta.height) > MAX_SIDE || size > MAX_BYTES;
  if (share) {
    if (ext === '.jpg' && !heavy) return { path: await write(src, buffer) };
    const jpg = await sharp(buffer).rotate().resize(1200, 630, { fit: 'cover' }).flatten({ background: '#202124' }).jpeg({ quality: 84 }).toBuffer();
    return { path: await write(src.replace(/\.\w+$/, '-share.jpg'), jpg) };
  }
  if (ext === '.webp' && !heavy) return { path: await write(src, buffer), style: await classify(buffer) };
  const webp = await sharp(buffer).rotate().resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  // The old extension stays in the name so that foto.jpg and foto.png never collide.
  return { path: await write(src.replace(/\.(\w+)$/, '-$1.webp'), webp), style: await classify(webp) };
}
