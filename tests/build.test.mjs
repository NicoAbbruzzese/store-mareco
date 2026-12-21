import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { build } from '../scripts/build.mjs';
import { classify } from '../scripts/lib/images.mjs';

sharp.cache(false); // otherwise Windows keeps the files open and they cannot be cleaned up
const root = fileURLToPath(new URL('..', import.meta.url));
const tmp = await mkdtemp(path.join(os.tmpdir(), 'mareco-'));
after(() => rm(tmp, { recursive: true, force: true }));
const solid = (r, g, b, alpha = 1) => ({ create: { width: 200, height: 200, channels: 4, background: { r, g, b, alpha } } });
/** A 100 px square in the middle of a transparent canvas. */
const cutout = async (r, g, b) => sharp(solid(0, 0, 0, 0)).composite([{ input: await sharp({ ...solid(r, g, b) }).resize(100, 100).png().toBuffer() }]).png().toBuffer();

test('photo backgrounds: full frame, light and dark', async () => {
  assert.equal(await classify(await sharp(solid(200, 30, 30)).jpeg().toBuffer()), 'is-photo');
  assert.equal(await classify(await cutout(20, 20, 20)), 'is-light');
  assert.equal(await classify(await cutout(240, 240, 240)), 'is-dark');
});

test('a phone photo and a new logo uploaded from the panel are published ready for the web', async () => {
  for (const d of ['content', 'assets', 'css', 'js', 'index.html']) await cp(path.join(root, d), path.join(tmp, d), { recursive: true });
  const noise = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: '#888', noise: { type: 'gaussian', mean: 128, sigma: 30 } } }).withMetadata({ orientation: 6 }).jpeg({ quality: 90 }).toBuffer();
  await writeFile(path.join(tmp, 'assets/img/celular.jpg'), noise);
  await writeFile(path.join(tmp, 'assets/img/logo-nuevo.png'), await cutout(255, 255, 255));
  await writeFile(path.join(tmp, 'content/products/taza.json'), JSON.stringify({ name: 'Taza </script>', category: 'content/categories/sublimacion.json', price: 9000, photo: 'assets/img/celular.jpg', photoHover: 'assets/img/no-existe.jpg' }));
  const branding = JSON.parse(await readFile(path.join(tmp, 'content/settings/branding.json'), 'utf8'));
  await writeFile(path.join(tmp, 'content/settings/branding.json'), JSON.stringify({ ...branding, logo: 'assets/img/logo-nuevo.png' }));

  const { data, warnings, out } = await build({ root: tmp, siteUrl: 'https://example.com/tienda' });
  const p = data.products.find((x) => x.id === 'taza');
  const file = path.join(out, p.img), meta = await sharp(file).metadata();
  assert.deepEqual([p.img, meta.format, meta.width, meta.height], ['assets/img/celular-jpg.webp', 'webp', 1200, 1600]);
  assert.equal(meta.exif, undefined);
  assert.ok((await stat(file)).size < noise.length);
  assert.equal(data.config.brand.logo, 'assets/img/logo-nuevo-png.webp');
  assert.match(warnings.join(), /no-existe/);

  const html = await readFile(path.join(out, 'index.html'), 'utf8');
  assert.match(html, /og:image" content="https:\/\/example\.com\/tienda\/assets\/img\/brand\/og-mareco\.jpg"/);
  assert.doesNotMatch(html, /%\w+%/);
  assert.ok(!(await readFile(path.join(out, 'js/data.js'), 'utf8')).includes('</script>'));
});
