// カレンダー：月のマス目と、日ごとの記録のまとめ

// 日曜はじまり。空きマスは null、日付マスは { day, key }
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array(first.getDay()).fill(null);
  for (let d = 1; d <= days; d++) cells.push({ day: d, key: dayKey(new Date(year, month, d).toISOString()) });
  while (cells.length % 7) cells.push(null);
  return cells;
}

// 端末の時刻で YYYY-MM-DD
export function dayKey(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function groupByDay({ meals = [], sos = [], chats = [] } = {}) {
  const out = {};
  const get = k => (out[k] ||= { meals: [], sos: [], chats: [], binge: 0 });
  for (const m of meals) { const b = get(dayKey(m.time)); b.meals.push(m); if (m.isBinge) b.binge++; }
  for (const s of sos) get(dayKey(s.time)).sos.push(s);
  for (const c of chats) get(dayKey(c.time)).chats.push(c);
  return out;
}
