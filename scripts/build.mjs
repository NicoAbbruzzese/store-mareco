/* content/ + index.html + css/ + js/ + assets/  →  dist/ (what gets published). */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildData, readContent } from './lib/content.mjs';
import { publishImage } from './lib/images.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Photos used directly by css/js, not chosen from the panel.
const FIXED = ['assets/img/hero/tote-mural.webp', 'assets/img/personalizados/remera-blanca-lisa.webp', 'assets/img/personalizados/remera-negra-lisa.webp'];
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export async function build({ root = ROOT, out = path.join(root, 'dist'), siteUrl = process.env.SITE_URL || '' } = {}) {
  const warnings = new Set();
  const content = await readContent(root);

  // First pass collects the photos in use; second pass writes data with their published paths.
  const used = new Set(FIXED);
  buildData(content, { image: (p) => { if (p.startsWith('assets/') && !p.includes('..') && existsSync(path.join(root, p))) used.add(p); return p; } });
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const share = content.branding.shareImage?.replace(/^\/+/, '');
  const published = new Map();
  const styles = {};
  await Promise.all([...used].map(async (src) => {
    try {
      const r = await publishImage(root, out, src, { share: src === share });
      published.set(src, r.path);
      if (r.style) styles[r.path] = r.style;
    } catch (e) { warnings.add(`No se pudo procesar la foto "${src}" (${e.message}).`); }
  }));
  const data = buildData(content, { image: (p) => published.get(p), warn: (m) => warnings.add(m) });
  data.products.forEach((p) => { if (p.photoBg && p.img) styles[p.img] = `is-${p.photoBg}`; delete p.photoBg; });

  const sorted = Object.fromEntries(Object.entries(styles).sort(([a], [b]) => a.localeCompare(b)));
  // "<" is escaped so no text can close the script tag; the file is plain JS and loads before app.js.
  const js = Object.entries({ MARECO_CONFIG: data.config, MARECO_CATEGORIES: data.categories, MARECO_COMBOS_CAT: data.combos, MARECO_PRODUCTS: data.products, MARECO_TEXTS: data.texts, MARECO_IMG_STYLES: sorted })
    .map(([k, v]) => `window.${k} = ${JSON.stringify(v).replace(/</g, '\\u003c')};`).join('\n') + '\n';

  await Promise.all([cp(path.join(root, 'css'), path.join(out, 'css'), { recursive: true }), cp(path.join(root, 'js'), path.join(out, 'js'), { recursive: true }), cp(path.join(root, 'assets/img/brand'), path.join(out, 'assets/img/brand'), { recursive: true })]);
  await writeFile(path.join(out, 'js/data.js'), js);
  await writeFile(path.join(out, '.nojekyll'), '');

  // Same content, same version: browsers only download again what really changed.
  const hash = createHash('sha256');
  for (const d of ['css', 'js']) for (const f of (await readdir(path.join(out, d))).sort()) hash.update(await readFile(path.join(out, d, f)));
  const base = siteUrl && siteUrl.replace(/\/*$/, '/');
  const vars = {
    version: hash.digest('hex').slice(0, 10), title: data.head.title, description: data.head.description, shareText: data.head.shareText,
    shareImage: data.head.shareImage ? base + data.head.shareImage : '', siteUrl: base,
    icon: data.head.favicon ? `<link rel="icon" href="${attr(data.head.favicon)}">` : '<link rel="icon" type="image/svg+xml" href="assets/img/brand/icono.svg">\n  <link rel="alternate icon" type="image/png" href="assets/img/brand/favicon.png">',
  };
  const html = (await readFile(path.join(root, 'index.html'), 'utf8')).replace(/%(\w+)%/g, (m, k) => (k in vars ? (k === 'icon' ? vars[k] : attr(vars[k])) : m));
  await writeFile(path.join(out, 'index.html'), html);
  return { data, styles: sorted, warnings: [...warnings], out };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { data, warnings } = await build();
  console.log(`dist/ listo: ${data.products.length} productos, ${data.categories.length} categorías.`);
  const ci = process.env.GITHUB_ACTIONS;
  warnings.forEach((w) => console.log(ci ? `::warning::${w}` : `  aviso: ${w}`));
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `### Tienda Mareco\n\n${data.products.length} productos publicados.\n\n${warnings.map((w) => `- ${w}`).join('\n') || 'Sin avisos.'}\n`);
}
