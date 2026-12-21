/* Pages CMS drops, on save, any key its form does not describe.
   These tests make sure .pages.yml covers every key and accepts every value in content/. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = fileURLToPath(new URL('..', import.meta.url));
const cfg = YAML.parse(readFileSync(`${root}.pages.yml`, 'utf8'));
const TYPES = ['string', 'text', 'number', 'boolean', 'select', 'reference', 'image', 'object'];
const resolve = (f) => {
  if (f.component) assert.ok(cfg.components[f.component], `unknown component ${f.component}`);
  const { component, ...own } = f;
  return { ...(component && cfg.components[component]), ...own };
};
const entries = cfg.content.flatMap((g) => g.items);
const filesOf = (e) => (e.type === 'collection' ? readdirSync(root + e.path).map((f) => `${e.path}/${f}`) : [e.path]);

function check(def, value, at) {
  const f = resolve(def), o = f.options || {};
  const many = f.list || o.multiple;
  if (value === undefined) return assert.ok(!f.required, `${at} is required`);
  if (many) {
    assert.ok(Array.isArray(value), `${at} must be a list`);
    const max = f.list?.max ?? o.multiple?.max ?? o.max;
    if (max) assert.ok(value.length <= max, `${at} has more than ${max}`);
  }
  for (const v of many ? value : [value]) {
    if (v === '') { assert.ok(!f.required, `${at} is blank`); continue; }
    if (f.type === 'object') { checkAll(f.fields, v, at); continue; }
    assert.equal(typeof v, { number: 'number', boolean: 'boolean' }[f.type] || 'string', at);
    if (f.type === 'select') assert.ok(o.values.some((x) => (x.value ?? x) === v), `${at}: "${v}" is not an option`);
    if (f.type === 'reference') { const e = entries.find((x) => x.name === o.collection); assert.ok(v.startsWith(`${e.path}/`) && existsSync(root + v), `${at}: ${v}`); }
    if (f.type === 'image') assert.ok(existsSync(root + v), `${at}: ${v} does not exist`);
    if (o.maxlength) assert.ok(v.length <= o.maxlength, `${at} is longer than ${o.maxlength}`);
    if (f.type === 'number') { assert.ok(v >= (o.min ?? -Infinity) && v <= (o.max ?? Infinity), at); }
    if (f.pattern) assert.match(v, new RegExp(f.pattern.regex), at);
  }
}
function checkAll(fields, value, at) {
  for (const k of Object.keys(value)) assert.ok(fields.some((f) => f.name === k), `${at}.${k} would be deleted when saving`);
  fields.forEach((f) => check(f, value[f.name], `${at}.${f.name}`));
}
const walk = (fields, fn) => fields.forEach((d) => { const f = resolve(d); fn(f); if (f.fields) walk(f.fields, fn); });

test('every content file fits its form', () => {
  for (const e of entries) for (const file of filesOf(e)) checkAll(e.fields, JSON.parse(readFileSync(root + file, 'utf8')), file);
});

test('forms are well defined and every visible field has a plain-language label', () => {
  const names = entries.map((e) => e.name);
  assert.equal(new Set(names).size, names.length);
  for (const e of entries) walk(e.fields, (f) => {
    assert.ok(TYPES.includes(f.type), `${e.name}.${f.name}: type ${f.type}`);
    assert.match(f.name, /^[\w-]+$/);
    assert.ok(f.hidden || f.label, `${e.name}.${f.name} has no label`);
    if (f.type === 'reference') assert.ok(names.includes(f.options.collection));
    if (f.pattern) assert.ok(new RegExp(f.pattern.regex) && f.pattern.message);
  });
});

test('content files cannot be left out of the panel, and single files cannot be deleted from it', () => {
  const covered = new Set(entries.flatMap(filesOf));
  const all = readdirSync(`${root}content`, { recursive: true }).map((f) => `content/${f.replace(/\\/g, '/')}`).filter((f) => f.endsWith('.json'));
  assert.deepEqual(all.filter((f) => !covered.has(f)), []);
  entries.filter((e) => e.type === 'file').forEach((e) => assert.equal(e.operations.delete, false, e.name));
});
