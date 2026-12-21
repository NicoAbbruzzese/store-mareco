import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildData, prune, readContent, slug } from '../scripts/lib/content.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const original = await readContent(root);
/** Builds a copy of the real content after `edit` changes it, the way the panel would. */
const run = (edit = () => {}) => {
  const c = structuredClone(original), warnings = [];
  edit(c);
  // Same cleaning as readContent(): file by file, so an empty folder is still a list.
  for (const [k, v] of Object.entries(c)) c[k] = Array.isArray(v) ? v.map(prune) : prune(v) || {};
  return { ...buildData(c, { warn: (w) => warnings.push(w) }), warnings };
};
const find = (d, id) => d.products.find((p) => p.id === id);
const add = (extra) => (c) => c.products.push({ id: 'nuevo', name: 'Nuevo', category: 'content/categories/costura.json', ...extra });

test('blank form fields count as missing, but 0 and false are kept', () => {
  assert.deepEqual(prune({ a: '', b: null, c: [], d: {}, e: 0, f: false, g: [{ x: '' }], h: ' hola ' }), { e: 0, f: false, h: 'hola' });
  assert.equal(slug('Nombre y Apellido: ¿Ñandú?'), 'nombre-y-apellido-nandu');
});

test('the current content publishes without warnings', () => {
  const d = run();
  assert.deepEqual(d.warnings, []);
  assert.equal(new Set(d.products.map((p) => p.id)).size, d.products.length);
});

test('a product with only the basics can be sold', () => {
  const p = find(run(add({ price: 5000, sizes: [], colors: [], variants: [], tiers: [], customFields: [] })), 'nuevo');
  assert.equal(p.price, 5000);
  for (const k of ['sizes', 'colors', 'variants', 'tiers', 'custom']) assert.ok(!(k in p), k);
});

test('without a price it is quoted on request; with formats or quantities the price comes from them', () => {
  assert.equal(find(run(add({})), 'nuevo').price, null);
  assert.equal(find(run(add({ variants: [{ label: 'A', price: 700 }] })), 'nuevo').price, 700);
  const p = find(run(add({ tiers: [{ min: 50, price: 80 }, { min: 1, price: 100 }] })), 'nuevo');
  assert.equal(p.price, 100);
  assert.deepEqual(p.tiers.map((t) => t.min), [1, 50]);
});

test('incomplete products are left out and reported', () => {
  const d = run(add({ category: undefined }));
  assert.equal(find(d, 'nuevo'), undefined);
  assert.match(d.warnings.join(), /categoría/);
});

test('sizes follow the usual order whatever order they were ticked in', () => {
  assert.deepEqual(find(run(add({ sizes: ['XL', 'S', '10', '2'] })), 'nuevo').sizes, ['2', '10', 'S', 'XL']);
});

test('out of stock (0) is kept, and a lower "previous price" is ignored', () => {
  assert.equal(find(run(add({ price: 10, stock: 0 })), 'nuevo').stock, 0);
  assert.equal(find(run(add({ price: 10, previousPrice: 5 })), 'nuevo').was, undefined);
  assert.equal(find(run(add({ price: 10, previousPrice: 15 })), 'nuevo').was, 15);
});

test('deleting a product also removes the kits and links that used it', () => {
  const d = run((c) => { c.products = c.products.filter((p) => p.id !== 'tote-mascota'); });
  assert.equal(find(d, 'kit-mascota'), undefined);
  assert.equal(d.texts.home.hero.product, undefined);
  assert.ok(d.warnings.length >= 2);
});

test('an empty shop and empty pages still build', () => {
  const d = run((c) => { c.products = []; c.kits = []; c.home = {}; c.custom = {}; c.howTo = {}; c.other = {}; });
  assert.deepEqual(d.products, []);
  assert.deepEqual(d.texts.home.featured, []);
});

test('changing a number updates every text that mentions it', () => {
  const d = run((c) => { c.promos.transferDiscount = 20; c.promos.installments = 6; c.promos.freeShippingFrom = null; });
  const all = JSON.stringify([d.config, d.texts]);
  assert.equal(d.config.payments.transferDiscount, 0.2);
  assert.ok(d.config.announcements.includes('20% OFF pagando por transferencia'));
  assert.ok(all.includes('hasta 6 cuotas'));
  assert.doesNotMatch(all, /15%|\{\w+\}|Envío gratis en compras/);
});

test('nothing mentions a discount or instalments that are switched off', () => {
  const d = run((c) => { c.promos.transferDiscount = 0; c.promos.installments = 1; });
  assert.ok(!d.config.announcements.some((a) => /cuotas|OFF/.test(a)));
  assert.doesNotMatch(JSON.stringify(d.texts), /0%|1 cuotas|\{\w+\}/);
  assert.match(JSON.stringify(d.texts), /tarjetas de crédito y débito/);
});

test('only https links are published', () => {
  const d = run((c) => { c.payments.mercadoPagoLink = 'javascript:alert(1)'; });
  assert.equal(d.config.payments.mercadoPagoLink, '');
});
