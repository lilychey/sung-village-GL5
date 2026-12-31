import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createArtifactStore } from '../src/store/artifactdb.js';
import { detectRisk } from '../src/safety.js';
import { parseMealResult } from '../src/prompts.js';
import { httpAI } from '../src/ai/http.js';
import { estimatedKeys } from '../src/nutrition.js';

function strictDb() {
  const m = new Map();
  const segs = p => p.split('/').length;
  return {
    doc(p) { if (segs(p) % 2) throw new Error('doc path must be even: ' + p); return { set: async d => m.set(p, d), get: async () => ({ exists: m.has(p), data: () => m.get(p) }) }; },
    collection(p) { if (!(segs(p) % 2)) throw new Error('collection path must be odd: ' + p); return { get: async () => ({ docs: [...m].filter(([k]) => k.startsWith(p + '/') && segs(k) === segs(p) + 1).map(([, v]) => ({ data: () => v })) }) }; },
  };
}

test('C1 artifact store respects segment parity', async () => {
  const s = createArtifactStore(strictDb(), 'u1');
  await s.addMeal({ id: 'm1', time: new Date().toISOString() });
  await s.addSos({ id: 's1', time: new Date().toISOString() });
  assert.equal((await s.listMeals(null)).length, 1);
  assert.equal((await s.listSos(null)).length, 1);
  await s.saveSettings({ showCalories: true });
  assert.equal((await s.getSettings()).showCalories, true);
});

test('I2 crisis phrasings', () => {
  for (const t of ['吐きたい', '吐いてしまった', 'しにたい', '死のうかな', '消えてしまいたい', 'いなくなりたい', '自傷', 'リスカした', '嘔吐した'])
    assert.equal(detectRisk(t), 'crisis', t);
  assert.equal(detectRisk('ため息を吐く'), null);
  assert.equal(detectRisk('息を吐いて落ち着いた'), null);
});

test('I5 truncated JSON never shown raw', () => {
  const r = parseMealResult('{"nutrients":{"carbs":50},"feedback":"よく食べ');
  assert.ok(!r.feedback.includes('{'), r.feedback);
  assert.equal(parseMealResult('{"feedback":"いいね","nutr').feedback, 'いいね');
});

test('I6 http call times out', async () => {
  const ai = httpAI({ provider: 'openai', apiKey: 'k', timeoutMs: 30, fetch: (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new Error('aborted')))) });
  await assert.rejects(ai.complete({ system: 's', messages: [{ role: 'user', content: 'x' }] }), e => e.code === 'timeout');
});

test('I7 429 maps to rate_limited', async () => {
  const ai = httpAI({ provider: 'openai', apiKey: 'k', fetch: async () => ({ ok: false, status: 429, json: async () => ({}) }) });
  await assert.rejects(ai.complete({ system: 's', messages: [{ role: 'user', content: 'x' }] }), e => e.code === 'rate_limited');
});

test('I1 estimatedKeys only counts meals with nutrients', () => {
  const k = estimatedKeys([{ nutrients: null }, { nutrients: { protein: 10 } }, {}]);
  assert.deepEqual([...k], ['protein']);
  assert.equal(estimatedKeys([{ nutrients: null }]).size, 0);
});
