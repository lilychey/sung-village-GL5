import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalStore, memoryStorage } from '../src/store/local.js';
import { createArtifactStore } from '../src/store/artifactdb.js';
import { buildChatMessages, parseChatResult } from '../src/prompts.js';
import { validBarcode, parseOffProduct, lookupProduct } from '../src/barcode.js';

function strictDb() {
  const m = new Map(); const segs = p => p.split('/').length;
  return {
    doc(p) { if (segs(p) % 2) throw new Error('doc ' + p); return { set: async d => m.set(p, d), get: async () => ({ exists: m.has(p), data: () => m.get(p) }) }; },
    collection(p) { if (!(segs(p) % 2)) throw new Error('col ' + p); return { get: async () => ({ docs: [...m].filter(([k]) => k.startsWith(p + '/') && segs(k) === segs(p) + 1).map(([, v]) => ({ data: () => v })) }) }; },
  };
}
const now = new Date().toISOString();

test('chat store local + artifact, export/import', async () => {
  for (const s of [createLocalStore(memoryStorage()), createArtifactStore(strictDb(), 'u')]) {
    await s.addChat({ id: 'c1', time: now, role: 'user', text: 'hi' });
    await s.addChat({ id: 'c0', time: new Date(2020, 0, 1).toISOString(), role: 'user', text: 'old' });
    assert.deepEqual((await s.listChats(new Date(2025, 0, 1).toISOString())).map(c => c.id), ['c1']);
    const data = await s.exportAll();
    assert.equal(data.chat.length, 2);
    const t = createLocalStore(memoryStorage());
    assert.equal((await t.importAll(data)).added, 2);
    assert.equal((await t.importAll(data)).added, 0);
  }
});

test('parseChatResult with meal', () => {
  const r = parseChatResult('{"reply":"おいしそう！","meal":{"time":"2026-12-31T12:00:00","text":"パン3個","nutrients":{"carbs":120,"x":1},"isBinge":true,"cravings":["carb","nope"],"feeling":["anxious"],"triggers":["afterPeople"],"body":["bloating"]},"sources":["regular-eating","fake"]}');
  assert.equal(r.reply, 'おいしそう！');
  assert.deepEqual(r.meal.nutrients, { carbs: 120 });
  assert.deepEqual(r.meal.cravings, ['carb']);
  assert.equal(r.meal.isBinge, true);
  assert.deepEqual(r.meal.body, ['bloating']);
  assert.deepEqual(r.sources, ['regular-eating']);
});

test('parseChatResult without meal / bad time / plain text / truncated', () => {
  assert.equal(parseChatResult('{"reply":"うん","meal":null}').meal, null);
  const bad = parseChatResult('{"reply":"a","meal":{"time":"きのう","text":"x"}}');
  assert.ok(Number.isFinite(Date.parse(bad.meal.time)));
  assert.deepEqual(parseChatResult('そうなんだね'), { reply: 'そうなんだね', meal: null, sources: [] });
  assert.ok(!parseChatResult('{"reply":"途中で').reply.includes('{'));
});

test('buildChatMessages', () => {
  const m = buildChatMessages({ coach: 'C', history: [{ role: 'user', content: 'パン食べた' }], today: {}, hours: 2, statuses: {}, traits: {}, showCalories: false, now: new Date() });
  assert.match(m.system, /"reply"/);
  assert.match(m.system, /"meal"/);
  assert.match(m.system, /regular-eating/);
  assert.equal(m.messages.at(-1).role, 'user');
});

test('validBarcode', () => {
  assert.equal(validBarcode('4901234567894'), true);
  assert.equal(validBarcode('4901234567890'), false);
  assert.equal(validBarcode('49012344'), false);
  assert.equal(validBarcode('96385074'), true);
  assert.equal(validBarcode('036000291452'), true);
  assert.equal(validBarcode('abc'), false);
});

test('parseOffProduct', () => {
  const j = { status: 1, product: { product_name: 'テストヨーグルト', brands: 'メーカー', serving_size: '100g', nutriments: { 'energy-kcal_100g': 60, proteins_100g: 3.5, fat_100g: 3, carbohydrates_100g: 5, salt_100g: 0.1, fiber_100g: 'x' } } };
  const p = parseOffProduct(j);
  assert.equal(p.name, 'テストヨーグルト');
  assert.equal(p.per100g.protein, 3.5);
  assert.equal(p.per100g.kcal, 60);
  assert.equal(p.per100g.carbs, 5);
  assert.equal(p.per100g.fiber, undefined);
  assert.equal(parseOffProduct({ status: 0 }), null);
});

test('lookupProduct uses OFF then falls back', async () => {
  const f = async url => ({ ok: true, json: async () => (url.includes('4901234567894') ? { status: 1, product: { product_name: 'A', nutriments: {} } } : { status: 0 }) });
  assert.equal((await lookupProduct('4901234567894', { fetch: f })).name, 'A');
  assert.equal(await lookupProduct('4901234567890', { fetch: f }), null);
  const sample = async () => ({ text: '{"name":"B","brand":"","per100g":{"protein":2}}' });
  assert.equal((await lookupProduct('96385074', { fetch: null, sample })).name, 'B');
});
