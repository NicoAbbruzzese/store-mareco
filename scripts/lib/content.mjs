/* Turns the files edited in Pages CMS (content/**) into the data the storefront reads.
   Rule: a mistake in the panel must never take the shop down. Anything incomplete is
   repaired or skipped, and reported through `warn`. */
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const SIZE_ORDER = ['2', '4', '6', '8', '10', '12', '14', '16', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'Único'];
const COMBOS = { showInMenu: false, label: 'Promos y combos', line: 'Kits y precio por cantidad', blurb: 'Kits armados y precios por cantidad.' };

/* ------------------------------- Helpers -------------------------------- */
export const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const refId = (ref) => (ref ? path.posix.basename(String(ref), '.json') : undefined);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Drops "", null, [] and {} so that a blank form field equals a missing one. 0 and false stay. */
export function prune(v) {
  if (typeof v === 'string') return v.trim() === '' ? undefined : v.trim();
  if (Array.isArray(v)) { const a = v.map(prune).filter((x) => x !== undefined); return a.length ? a : undefined; }
  if (v && typeof v === 'object') {
    const e = Object.entries(v).map(([k, x]) => [k, prune(x)]).filter(([, x]) => x !== undefined);
    return e.length ? Object.fromEntries(e) : undefined;
  }
  return v ?? undefined;
}

/** Removes keys whose value is undefined. */
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const byOrder = (a, b) => (a.order ?? -1) - (b.order ?? -1) || a.id.localeCompare(b.id);
const safeUrl = (u) => (/^https:\/\//i.test(u || '') ? u : '');

/** Gives every row a unique id: its own, or one made from its label. */
function withIds(rows, label = 'label') {
  const seen = new Set();
  return rows.map((r) => {
    const base = r.id || slug(r[label]) || 'item';
    let id = base;
    for (let n = 2; seen.has(id); n++) id = `${base}-${n}`;
    seen.add(id);
    return { ...r, id };
  });
}

/* -------------------------------- Reading ------------------------------- */
export async function readContent(root) {
  const dir = path.join(root, 'content');
  const json = async (f) => {
    try { return prune(JSON.parse(await readFile(path.join(dir, f), 'utf8'))) || {}; } catch (e) { throw new Error(`content/${f}: ${e.message}`); }
  };
  const folder = async (name) => {
    const files = (await readdir(path.join(dir, name)).catch(() => [])).filter((f) => f.endsWith('.json')).sort();
    return Promise.all(files.map(async (f) => ({ ...(await json(`${name}/${f}`)), id: refId(f) })));
  };
  const [categories, products, kits, business, branding, promos, payments, shipping, home, custom, howTo, other] = await Promise.all([
    folder('categories'), folder('products'), folder('kits'),
    ...['settings/business', 'settings/branding', 'settings/promos', 'settings/payments', 'settings/shipping', 'pages/home', 'pages/personalizados', 'pages/como-comprar', 'pages/otras'].map((f) => json(`${f}.json`)),
  ]);
  return { categories, products, kits, business, branding, promos, payments, shipping, home, custom, howTo, other };
}

/* ------------------------------ Transforming ---------------------------- */
/** image(path) returns the published path, or undefined when the file does not exist. */
export function buildData(c, { image = (p) => p, warn = () => {} } = {}) {
  const pic = (p, where) => {
    if (!p) return undefined;
    const out = image(String(p).replace(/^\/+/, ''));
    if (!out) warn(`${where}: no existe la foto "${p}".`);
    return out;
  };

  /* Numbers used in texts: change once, updated everywhere */
  const { promos } = c;
  const installments = Math.max(1, Math.round(promos.installments || 1));
  const percent = Math.min(90, Math.max(0, promos.transferDiscount || 0));
  const free = promos.freeShippingFrom > 0 ? promos.freeShippingFrom : null;
  const place = c.business.place || '';
  const production = promos.productionTime || 'unos días';
  const tokens = {
    cuotas: String(installments),
    descuento: String(percent),
    envio_gratis: free ? `Envío gratis en compras desde $${Math.round(free).toLocaleString('es-AR')}.` : '',
    produccion: production,
    lugar: place,
    duenia: c.business.owner || '',
  };
  // What is switched off is not mentioned: "(15% OFF)" and whole sentences about it disappear.
  const off = [installments <= 1 && '{cuotas}', !percent && '{descuento}'].filter(Boolean);
  const mentions = (t) => off.some((x) => t.includes(x));
  const clean = (t) => (mentions(t)
    ? t.replace(/\s*\([^()]*\)/g, (m) => (mentions(m) ? '' : m)).split(/(?<=[.!?])\s+/).filter((x) => !mentions(x)).join(' ')
    : t);
  const fill = (v) => {
    if (typeof v === 'string') return clean(v).replace(/\{(\w+)\}/g, (m, k) => tokens[k] ?? m).trim();
    if (Array.isArray(v)) return v.map(fill);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)]));
    return v;
  };
  const announcements = (promos.announcements || []).map(fill).filter(Boolean);

  /* Categories */
  const cats = c.categories.filter((x) => x.label && x.id !== 'combos').sort(byOrder).map((x) => compact({
    id: x.id, label: x.label, line: x.line || '', blurb: x.blurb || '', img: pic(x.photo, x.label), hidden: x.showInMenu === false || undefined,
  }));
  const cb = { ...COMBOS, ...c.categories.find((x) => x.id === 'combos') };
  const combos = { id: 'combos', label: cb.label, line: cb.line, blurb: cb.blurb };
  const catIds = new Set([...cats.map((x) => x.id), 'combos']);

  /* Products and kits */
  const common = (p) => {
    const colorImgs = Object.fromEntries((p.colorPhotos || []).filter((x) => x.color && x.photo).map((x) => [x.color, pic(x.photo, p.name)]).filter(([, v]) => v));
    return {
      desc: p.description || '',
      details: p.details || [],
      sizes: p.sizes && [...p.sizes].sort((a, b) => (SIZE_ORDER.indexOf(a) + 1 || 99) - (SIZE_ORDER.indexOf(b) + 1 || 99)),
      colors: p.colors,
      colorImgs: Object.keys(colorImgs).length ? colorImgs : undefined,
      custom: p.customFields && withIds(p.customFields.filter((f) => f.label)).map((f) => compact({
        id: f.id, label: f.label, max: f.maxLength, placeholder: f.placeholder, type: f.multiline ? 'textarea' : undefined, inputmode: f.numeric ? 'numeric' : undefined,
      })),
    };
  };

  const products = [];
  for (const p of [...c.products].sort(byOrder)) {
    if (p.visible === false) continue;
    if (!p.name) { warn(`Producto "${p.id}": le falta el nombre, no se publica.`); continue; }
    const cat = refId(p.category);
    if (!catIds.has(cat)) { warn(`"${p.name}": le falta una categoría válida, no se publica.`); continue; }
    const variants = (p.variants || []).filter((v) => v.label && isNum(v.price));
    const tiers = (p.tiers || []).filter((t) => isNum(t.price)).map((t) => ({ min: t.min || 1, price: t.price })).sort((a, b) => a.min - b.min);
    const price = variants.length ? variants[0].price : tiers.length ? tiers[0].price : isNum(p.price) && p.price > 0 ? p.price : null;
    const img = pic(p.photo, p.name);
    products.push(compact({
      id: p.id, cat, sub: p.type || 'Otros', name: p.name, price,
      was: price !== null && !variants.length && !tiers.length && p.previousPrice > price ? p.previousPrice : undefined,
      also: p.alsoIn && p.alsoIn.map(refId).filter((x) => catIds.has(x) && x !== cat),
      img, img2: img && pic(p.photoHover, p.name),
      illus: img ? undefined : p.illustration || 'sheet',
      ...common(p),
      variants: variants.length ? variants : undefined,
      tiers: tiers.length && !variants.length ? tiers : undefined,
      minQty: p.minQty > 1 ? p.minQty : undefined, unit: p.unit,
      stock: p.stock, top: p.featured || undefined, isNew: p.isNew || undefined,
      photoBg: p.photoBackground && p.photoBackground !== 'auto' ? p.photoBackground : undefined,
    }));
  }
  const byId = new Map(products.map((p) => [p.id, p]));

  const kits = [];
  for (const k of [...c.kits].sort(byOrder)) {
    if (k.visible === false) continue;
    const parts = (k.parts || []).filter((x) => x.product).map((x) => [refId(x.product), Math.max(1, x.quantity || 1)]);
    const missing = parts.filter(([id]) => !byId.has(id) || byId.get(id).price === null);
    if (!k.name || !parts.length || missing.length) { warn(`Kit "${k.name || k.id}": ${missing.length ? `usa productos que no están a la venta (${missing.map(([id]) => id).join(', ')})` : 'le falta el nombre o los productos'}, no se publica.`); continue; }
    if (byId.has(k.id)) { warn(`Kit "${k.name}": ya hay un producto con ese nombre, no se publica.`); continue; }
    let imgs = (k.photos || []).map((p) => pic(p, k.name)).filter(Boolean).slice(0, 2);
    if (!imgs.length) imgs = parts.map(([id]) => byId.get(id).img).filter(Boolean).slice(0, 2);
    kits.push(compact({
      id: k.id, cat: 'combos', sub: 'Kits', name: k.name, parts, price: k.price > 0 ? k.price : undefined,
      imgs: imgs.length > 1 ? imgs : undefined, img: imgs.length === 1 ? imgs[0] : undefined, illus: imgs.length ? undefined : 'sheet', ...common(k),
    }));
  }

  /* Settings */
  const b = c.business;
  const instagram = (b.instagram || '').replace(/^@|^https?:\/\/(www\.)?instagram\.com\/|\/+$/g, '');
  const methods = withIds((c.payments.methods || []).filter((m) => m.label && m.enabled !== false)).map((m) => compact({
    id: m.id, group: m.group || 'Otros', label: m.label, desc: m.desc || '', badges: m.badges || [],
    discount: m.transferDiscount ? 'transfer' : undefined, cuotas: m.installments || undefined, pickupOnly: m.pickupOnly || undefined,
  }));
  const shipping = withIds((c.shipping.options || []).filter((s) => s.label && s.enabled !== false)).map((s) => compact({
    id: s.id, label: s.label, desc: s.desc || '', price: s.price || 0, needsAddress: !!s.needsAddress, zone: s.motoZoneOnly ? 'moto' : undefined, icon: s.icon || 'truck',
  }));
  const bank = c.payments.bank || {};
  const config = {
    brand: { name: b.name || 'Mareco', owner: b.owner || 'Mareco', logo: pic(c.branding.logo, 'Logo') || '' },
    contact: {
      whatsapp: (b.whatsapp || '').replace(/\D/g, ''), whatsappDisplay: b.whatsappDisplay || b.whatsapp || '', email: b.email || '',
      instagram, instagramUrl: `https://www.instagram.com/${instagram}/`, catalogUrl: safeUrl(b.catalogUrl),
      place, location: [place, b.region].filter(Boolean).join(' · '), mapQuery: b.mapQuery || place, hours: b.hours || '',
    },
    announcements, cuotasSinInteres: installments, freeShippingFrom: free,
    kitDiscount: Math.min(90, Math.max(0, promos.kitDiscount || 0)) / 100, productionTime: production,
    payments: {
      transferDiscount: percent / 100, mercadoPagoLink: safeUrl(c.payments.mercadoPagoLink), paypalLink: safeUrl(c.payments.paypalLink),
      bank: Object.fromEntries(['alias', 'cbu', 'titular', 'banco', 'cuit'].map((k) => [k, bank[k] || ''])), methods,
    },
    shipping, motoZone: { from: c.shipping.motoZone?.from ?? 0, to: c.shipping.motoZone?.to ?? 9999 },
  };
  if (!config.contact.whatsapp) warn('Falta el número de WhatsApp: los pedidos no van a llegar.');
  if (!methods.length) warn('No hay ningún medio de pago activo.');
  if (!shipping.length) warn('No hay ninguna forma de entrega activa.');

  /* Page texts */
  const live = (ref, where) => { const id = refId(ref); if (!id) return undefined; if (byId.has(id)) return id; warn(`${where}: el producto "${id}" ya no está en la tienda.`); return undefined; };
  const photos = (rows, where) => (rows || []).map((r) => ({ ...r, photo: pic(r.photo, where) })).filter((r) => r.photo).map((r) => ({ alt: '', caption: '', ...r }));
  const h = c.home, cu = c.custom, how = c.howTo, o = c.other;
  const txt = (group, keys) => Object.fromEntries(keys.map((k) => [k, group?.[k] || '']));
  const texts = {
    home: {
      hero: { ...txt(h.hero, ['title', 'text', 'photoAlt', 'productLabel']), photo: pic(h.hero?.photo, 'Portada') || 'assets/img/hero/tote-mural.webp', product: live(h.hero?.product, 'Portada') },
      featuredTitle: h.featuredTitle || 'Productos destacados',
      featured: (h.featured || []).map((f) => ({ title: f.title || 'Destacados', products: (f.products || []).map((r) => live(r, `Destacados "${f.title}"`)).filter(Boolean), linkText: f.linkText || 'Ver toda la tienda', linkTo: f.linkTo || '#/productos' })).filter((f) => f.products.length),
      promos: txt(h.promos, ['title', 'text']), trust: txt(h.trust, ['title', 'text']),
      works: photos(h.works, 'Trabajos'), wideWork: photos(h.wideWork ? [h.wideWork] : [], 'Trabajo ancho')[0],
      reviews: (h.reviews || []).filter((r) => r.text).map((r) => ({ via: '', by: 'Cliente de Mareco', ...r })), about: h.about || [],
    },
    custom: {
      ...txt(cu, ['title', 'text', 'usesTitle']), steps: (cu.steps || []).map((s) => txt(s, ['title', 'text'])),
      uses: (cu.uses || []).filter((u) => u.label).map((u) => {
        const product = live(u.product, `Personalizados "${u.label}"`), cat = refId(u.category);
        const href = product ? `#/producto/${product}` : catIds.has(cat) ? `#/productos?${new URLSearchParams({ cat, ...(u.type && { tipo: u.type }) })}` : '#/productos';
        const photo = pic(u.photo, u.label);
        return compact({ label: u.label, href, photo, illus: photo ? undefined : u.illustration || 'sheet' });
      }),
      form: { ...txt(cu.form, ['title', 'text', 'note']), options: cu.form?.options || ['Otro'] },
    },
    howTo: {
      ...txt(how, ['title', 'text', 'payTitle', 'payText', 'faqTitle', 'faqText']), steps: (how.steps || []).map((s) => txt(s, ['title', 'text'])),
      faqs: (how.faqs || []).filter((f) => f.question && f.answer),
    },
    shop: { ...txt(o.shop, ['text', 'nudge']), searchChips: o.shop?.searchChips || [] },
    promos: txt(o.promos, ['title', 'text', 'qtyTitle', 'qtyText']), contact: txt(o.contact, ['title', 'text']), returns: o.returns || [],
  };

  return {
    config: { ...config, payments: { ...config.payments, methods: fill(methods) }, shipping: fill(shipping) },
    categories: cats, combos, products: [...products, ...kits], texts: fill(texts),
    head: {
      title: c.branding.siteTitle || config.brand.name, description: c.branding.siteDescription || '', shareText: c.branding.shareText || c.branding.siteDescription || '',
      shareImage: pic(c.branding.shareImage, 'Imagen para compartir'), favicon: pic(c.branding.favicon, 'Ícono de la pestaña'),
    },
  };
}
