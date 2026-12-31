import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalStore, memoryStorage } from '../src/store/local.js';
import { newId } from '../src/store/index.js';

const day = h => new Date(2026, 0, 2, h).toISOString();

test('add and list meals since', async () => {
  const s = createLocalStore(memoryStorage());
  await s.addMeal({ id: 'a', time: day(9), text: 'x' });
  await s.addMeal({ id: 'b', time: new Date(2025, 11, 30).toISOString(), text: 'old' });
  const list = await s.listMeals(new Date(2026, 0, 1).toISOString());
  assert.deepEqual(list.map(m => m.id), ['a']);
  await s.updateMeal({ id: 'a', time: day(9), text: 'y' });
  assert.equal((await s.listMeals(null)).find(m => m.id === 'a').text, 'y');
});

test('export excludes api key; import dedupes', async () => {
  const st = memoryStorage();
  st.setItem('coach.apiKey', 'SECRETKEY');
  const s = createLocalStore(st);
  await s.addMeal({ id: newId(), time: day(9), text: 'x' });
  await s.addSos({ id: newId(), time: day(10) });
  const data = await s.exportAll();
  assert.equal(data.version, 1);
  assert.ok(!JSON.stringify(data).includes('SECRETKEY'));
  const t = createLocalStore(memoryStorage());
  assert.equal((await t.importAll(data)).added, 2);
  assert.equal((await t.importAll(data)).added, 0);
  assert.equal((await t.listSos(null)).length, 1);
});

test('default settings', async () => {
  const s = createLocalStore(memoryStorage());
  const g = await s.getSettings();
  assert.equal(g.showCalories, false);
  assert.equal(g.provider, 'auto');
  await s.saveSettings({ ...g, showCalories: true });
  assert.equal((await s.getSettings()).showCalories, true);
});

test('throwing storage still works', async () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  const s = createLocalStore(bad);
  await s.addMeal({ id: 'a', time: day(9) });
  assert.equal((await s.listMeals(null)).length, 1);
});

test('newId unique', () => {
  assert.notEqual(newId(), newId());
});
