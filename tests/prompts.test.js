import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMealMessages, parseMealResult, buildSosMessages } from '../src/prompts.js';

test('parseMealResult extracts and cleans JSON', () => {
  const r = parseMealResult('はい\n```json\n{"nutrients":{"protein":20,"iron":"x","foo":1,"carbs":-3},"feedback":"いいね","suggestion":"卵"}\n```');
  assert.deepEqual(r.nutrients, { protein: 20 });
  assert.equal(r.feedback, 'いいね');
  assert.equal(r.suggestion, '卵');
});

test('parseMealResult falls back to text', () => {
  assert.deepEqual(parseMealResult('ごめんなさい'), { nutrients: null, feedback: 'ごめんなさい', suggestion: '', sources: [] });
  assert.equal(parseMealResult('').feedback, '記録しました。');
  assert.equal(parseMealResult('{broken').nutrients, null);
});

test('buildMealMessages includes coach and calorie rule', () => {
  const m = buildMealMessages({ coach: 'COACHTEXT', meal: { time: '2026-01-01T09:00:00', text: 'おにぎり' }, today: { protein: 10 }, showCalories: false });
  assert.match(m.system, /COACHTEXT/);
  assert.match(m.system, /カロリー.*触れない/);
  assert.equal(m.messages.at(-1).role, 'user');
  assert.match(m.messages.at(-1).content, /おにぎり/);
});

test('buildSosMessages ends with history user', () => {
  const h = [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }, { role: 'user', content: 'c' }];
  const m = buildSosMessages({ coach: 'C', history: h, context: { hours: 2, distortionIds: ['should'] } });
  assert.equal(m.messages.at(-1).content, 'c');
  assert.equal(m.messages.at(-1).role, 'user');
  assert.match(m.system, /べき思考/);
});
