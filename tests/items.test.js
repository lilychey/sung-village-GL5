import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMealResult, parseChatResult, buildMealMessages, buildChatMessages } from '../src/prompts.js';
import { cleanItems, contributions, itemRows } from '../src/nutrition.js';

test('cleanItems keeps named items with valid nutrients, drops junk, caps count', () => {
  const items = cleanItems([{ name: 'ご飯', amount: '150g', nutrients: { carbs: 55, x: 3, iron: -1 } }, { name: '', nutrients: { protein: 3 } }, 'bad', { name: '鮭', nutrients: { protein: 18, vitD: 20 } }]);
  assert.deepEqual(items, [{ name: 'ご飯', amount: '150g', nutrients: { carbs: 55 } }, { name: '鮭', amount: '', nutrients: { protein: 18, vitD: 20 } }]);
  assert.equal(cleanItems(Array.from({ length: 40 }, (_, i) => ({ name: 'a' + i, nutrients: { carbs: 1 } }))).length, 20);
  assert.deepEqual(cleanItems(null), []);
});

test('parsers carry items; prompts ask for items', () => {
  const r = parseMealResult('{"nutrients":{"carbs":55},"items":[{"name":"ご飯","amount":"150g","nutrients":{"carbs":55}}],"feedback":"よし"}');
  assert.equal(r.items[0].name, 'ご飯');
  const c = parseChatResult('{"reply":"ok","meal":{"text":"ご飯","items":[{"name":"ご飯","nutrients":{"carbs":55}}],"nutrients":{"carbs":55}}}');
  assert.equal(c.meal.items[0].nutrients.carbs, 55);
  assert.equal(parseMealResult('{"nutrients":{"carbs":1},"feedback":"a"}').items.length, 0);
  assert.match(buildMealMessages({ coach: 'C', meal: { text: 'x' }, today: {} }).system, /"items"/);
  assert.match(buildChatMessages({ coach: 'C', history: [{ role: 'user', content: 'x' }], today: {} }).system, /"items"/);
});

test('contributions: which foods gave a nutrient today, sorted, falls back to whole meal', () => {
  const meals = [
    { time: '2027-01-02T08:00:00', text: '朝ごはん', items: [{ name: 'ご飯', nutrients: { carbs: 55, iron: 0.2 } }, { name: '小松菜', nutrients: { iron: 2.8 } }], nutrients: { carbs: 55, iron: 3 } },
    { time: '2027-01-02T12:00:00', text: 'あさりのパスタ', nutrients: { iron: 4, carbs: 70 } },
  ];
  const c = contributions(meals, 'iron');
  assert.deepEqual(c.map(x => x.name), ['あさりのパスタ', '小松菜', 'ご飯']);
  assert.equal(c[0].value, 4);
  assert.equal(c[0].whole, true);
  assert.deepEqual(contributions(meals, 'vitD'), []);
});

test('itemRows formats main nutrients per item, hides kcal unless allowed', () => {
  const rows = itemRows({ items: [{ name: 'ご飯', amount: '150g', nutrients: { carbs: 55.3, kcal: 234, protein: 3.8 } }] }, { showCalories: false });
  assert.equal(rows[0].name, 'ご飯');
  assert.match(rows[0].text, /炭水化物 55g/);
  assert.match(rows[0].text, /たんぱく質 3.8g/);
  assert.doesNotMatch(rows[0].text, /kcal/);
  assert.match(itemRows({ items: [{ name: 'a', nutrients: { kcal: 234 } }] }, { showCalories: true })[0].text, /234kcal/);
  // no items: whole meal as one row
  assert.equal(itemRows({ text: 'パスタ', nutrients: { iron: 4 } })[0].name, 'パスタ');
  assert.deepEqual(itemRows({ text: 'x' }), []);
});

import { foodList, foodNutrients } from '../src/nutrition.js';
test('foodList flattens items across meals, whole meal when no items', () => {
  const meals = [
    { time: '2027-01-02T08:00:00', text: '朝', items: [{ name: 'ご飯', amount: '150g', nutrients: { carbs: 55 } }, { name: '小松菜', nutrients: { iron: 2.2 } }] },
    { time: '2027-01-02T12:00:00', text: 'パスタ', nutrients: { iron: 4 } },
    { time: '2027-01-02T15:00:00', text: 'メモだけ' },
  ];
  const f = foodList(meals);
  assert.deepEqual(f.map(x => x.name), ['ご飯', '小松菜', 'パスタ']);
  assert.equal(f[2].whole, true);
  assert.ok(f.every(x => x.id));
  assert.equal(new Set(f.map(x => x.id)).size, 3);
});
test('foodNutrients: each nutrient with % of daily target, biggest share first, kcal hidden', () => {
  const rows = foodNutrients({ nutrients: { iron: 2.0, calcium: 130, vitC: 30, kcal: 20 } });
  assert.deepEqual(rows.map(r => r.key), ['vitC', 'calcium', 'iron']);
  assert.equal(rows[0].pct, 30);
  assert.equal(rows[2].pct, 19);
  assert.match(rows[0].text, /30mg/);
  assert.ok(foodNutrients({ nutrients: { kcal: 20 } }, { showCalories: true }).some(r => r.key === 'kcal'));
  assert.deepEqual(foodNutrients({ nutrients: {} }), []);
});

import { foodIcon, highlights, mealLabel } from '../src/nutrition.js';
test('foodIcon picks an icon by food name, with a fallback', () => {
  assert.equal(foodIcon('ご飯'), '🍚'); assert.equal(foodIcon('おにぎり'), '🍙'); assert.equal(foodIcon('焼き鮭'), '🐟');
  assert.equal(foodIcon('食パン'), '🍞'); assert.equal(foodIcon('うどん'), '🍜'); assert.equal(foodIcon('ゆで卵'), '🥚');
  assert.equal(foodIcon('小松菜のおひたし'), '🥬'); assert.equal(foodIcon('ヨーグルト'), '🥛'); assert.equal(foodIcon('チョコ'), '🍫');
  assert.equal(foodIcon('バナナ'), '🍌'); assert.equal(foodIcon('コーヒー'), '☕'); assert.equal(foodIcon('豚の生姜焼き'), '🍖');
  assert.equal(foodIcon('なにか'), '🍽️');
});
test('highlights: nutrients the food is strong in (>=10% of target), max 3, no kcal', () => {
  const h = highlights({ nutrients: { vitC: 30, iron: 2.2, calcium: 130, protein: 1, kcal: 900 } });
  assert.deepEqual(h.map(x => x.label), ['ビタミンC', '鉄', 'カルシウム']);
  assert.equal(highlights({ nutrients: { protein: 1 } }).length, 0);
});
test('mealLabel by hour', () => {
  assert.equal(mealLabel('2027-01-02T07:30:00'), '朝');
  assert.equal(mealLabel('2027-01-02T12:10:00'), '昼');
  assert.equal(mealLabel('2027-01-02T15:30:00'), '間食');
  assert.equal(mealLabel('2027-01-02T19:00:00'), '夜');
  assert.equal(mealLabel('2027-01-02T23:30:00'), '夜食');
});
