import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUTRIENTS, sumNutrients, dayFraction, statusFor, localSuggestion, STATUS_LABEL } from '../src/nutrition.js';

test('sumNutrients treats missing as 0', () => {
  const s = sumNutrients([{ nutrients: { protein: 10, iron: 2 } }, {}, { nutrients: { protein: 5 } }]);
  assert.equal(s.protein, 15);
  assert.equal(s.iron, 2);
  assert.equal(s.carbs ?? 0, 0);
});

test('dayFraction clamps', () => {
  assert.equal(dayFraction(new Date(2026, 0, 1, 6, 0)), 0.2);
  assert.equal(dayFraction(new Date(2026, 0, 1, 14, 30)), 0.5);
  assert.equal(dayFraction(new Date(2026, 0, 1, 23, 0)), 1);
});

test('statusFor thresholds', () => {
  assert.equal(statusFor(54, 60, 1), 'ok');
  assert.equal(statusFor(36, 60, 1), 'some');
  assert.equal(statusFor(10, 60, 1), 'low');
  assert.equal(statusFor(12, 60, 0.2), 'ok');
});

test('localSuggestion picks first low in table order', () => {
  assert.match(localSuggestion({ carbs: 'ok', protein: 'low', iron: 'low' }), /卵/);
  assert.match(localSuggestion({ carbs: 'ok' }), /いい感じ/);
});

test('table shape', () => {
  assert.equal(NUTRIENTS[0].key, 'carbs');
  assert.ok(NUTRIENTS.find(n => n.key === 'kcal'));
  assert.equal(STATUS_LABEL.low, '足りてない');
});
