import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid, dayKey, groupByDay } from '../src/calendar.js';
import { isNutritionQuery, nutritionReport } from '../src/nutrition.js';

test('monthGrid: Jan 2027 starts on Friday (Sunday-first grid), 31 days, full weeks', () => {
  const g = monthGrid(2027, 0);
  assert.equal(g.length % 7, 0);
  assert.equal(g.findIndex(c => c && c.day === 1), 5);
  assert.equal(g.filter(Boolean).length, 31);
  assert.equal(monthGrid(2028, 1).filter(Boolean).length, 29);
});

test('dayKey uses local date; groupByDay buckets meals, sos, chat', () => {
  const d = new Date(2027, 0, 2, 23, 30);
  assert.equal(dayKey(d.toISOString()), '2027-01-02');
  const g = groupByDay({
    meals: [{ time: new Date(2027, 0, 2, 8).toISOString(), isBinge: false }, { time: new Date(2027, 0, 2, 21).toISOString(), isBinge: true }],
    sos: [{ time: new Date(2027, 0, 3, 15).toISOString() }],
    chats: [{ time: new Date(2027, 0, 2, 9).toISOString(), role: 'user' }],
  });
  assert.equal(g['2027-01-02'].meals.length, 2);
  assert.equal(g['2027-01-02'].binge, 1);
  assert.equal(g['2027-01-03'].sos.length, 1);
  assert.equal(g['2027-01-02'].chats.length, 1);
});

test('isNutritionQuery', () => {
  for (const t of ['今日の栄養は？', 'きょうの栄養どう', '何が足りてない？', '栄養の状態おしえて', '足りない栄養ある？', '今日なに食べたらいい']) assert.ok(isNutritionQuery(t), t);
  for (const t of ['パン食べた', 'お腹が張ってる', '栄養ドリンク飲んだ']) assert.ok(!isNutritionQuery(t), t);
});

test('nutritionReport: lists low/some/ok, hides kcal by default, handles no data', () => {
  const st = { meals: [{}], known: new Set(['protein', 'iron', 'carbs', 'kcal']), statuses: { protein: 'ok', iron: 'low', carbs: 'some', kcal: 'ok' }, total: { kcal: 900 } };
  const r = nutritionReport(st, { showCalories: false });
  assert.match(r.text, /鉄/);
  assert.match(r.text, /たんぱく質/);
  assert.ok(!/kcal|カロリー/.test(r.text));
  assert.match(r.suggestion, /.+/);
  assert.match(nutritionReport({ meals: [], known: new Set(), statuses: {}, total: {} }).text, /まだ記録/);
  assert.match(nutritionReport({ meals: [{}], known: new Set(), statuses: {}, total: {} }).text, /推定/);
  assert.match(nutritionReport(st, { showCalories: true }).text, /900kcal/);
});

import { searchKnowledge } from '../src/knowledge.js';
import { buildChatMessages } from '../src/prompts.js';
test('searchKnowledge finds relevant entries for Japanese questions', () => {
  assert.ok(searchKnowledge('なんでお腹が張るの？').map(k => k.id).includes('bloating-basics'));
  assert.ok(searchKnowledge('足のむくみを取るには').map(k => k.id).includes('leg-swelling'));
  assert.ok(searchKnowledge('紅茶と鉄の関係').map(k => k.id).includes('iron-tea'));
  assert.ok(searchKnowledge('過食の次の日に体重が増えるのはなぜ').map(k => k.id).includes('glycogen-water'));
  assert.ok(searchKnowledge('筋トレで気分はよくなる？').map(k => k.id).some(id => id.startsWith('rt-')));
  assert.ok(searchKnowledge('お腹').length <= 3);
  assert.deepEqual(searchKnowledge('zzzz'), []);
});
test('buildChatMessages question mode tells AI to answer with meal null', () => {
  const m = buildChatMessages({ coach: 'C', history: [{ role: 'user', content: 'なぜ？' }], today: {}, hours: 1, statuses: {}, question: true });
  assert.match(m.system, /質問/);
  assert.match(m.system, /meal は null/);
});
test('nutritionReport suggests for "some" when nothing is low', () => {
  const r = nutritionReport({ meals: [{}], known: new Set(['iron']), statuses: { iron: 'some' }, total: {} });
  assert.doesNotMatch(r.suggestion, /いい感じ/);
});
