// ブラウザ内（localStorage）に保存するストア
import { DEFAULT_SETTINGS, since, withImportExport } from './common.js';

export function memoryStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

const KEYS = { meals: 'coach.meals', sos: 'coach.sos', chat: 'coach.chat', settings: 'coach.settings' };

export function createLocalStore(storage = globalThis.localStorage) {
  const cache = {};
  function read(key, fallback) {
    if (key in cache) return cache[key];
    let v = fallback;
    try { const s = storage?.getItem(key); if (s) v = JSON.parse(s); } catch { /* 読めなければ既定値 */ }
    return (cache[key] = v);
  }
  function write(key, v) {
    cache[key] = v;
    try { storage?.setItem(key, JSON.stringify(v)); } catch { /* 保存できなくてもメモリには残す */ }
  }
  const upsert = kind => async item => {
    const list = read(KEYS[kind], []).filter(x => x.id !== item.id);
    list.push(item);
    write(KEYS[kind], list);
    return item;
  };
  return withImportExport({
    kind: 'local',
    addMeal: upsert('meals'),
    updateMeal: upsert('meals'),
    addSos: upsert('sos'),
    addChat: upsert('chat'),
    listChats: async s => since(read(KEYS.chat, []), s),
    listMeals: async s => since(read(KEYS.meals, []), s),
    listSos: async s => since(read(KEYS.sos, []), s),
    getSettings: async () => ({ ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) }),
    saveSettings: async s => write(KEYS.settings, { ...s }),
  });
}
