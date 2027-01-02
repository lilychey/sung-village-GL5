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
