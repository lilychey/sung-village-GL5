// 週のふりかえり集計（直近7日）

const DAY = 86400000;
const dayKey = iso => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

function rank(items, key) {
  const c = new Map();
  for (const it of items) for (const id of it[key] || []) c.set(id, (c.get(id) || 0) + 1);
  return [...c].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count).slice(0, 3);
}

export function weeklySummary(meals, sos, now) {
  const from = now.getTime() - 7 * DAY;
  const recent = list => (list || []).filter(x => { const t = new Date(x.time).getTime(); return t >= from && t <= now.getTime(); });
  const m = recent(meals).sort((a, b) => (a.time < b.time ? -1 : 1));
  const s = recent(sos);

  const byDay = new Map();
  for (const meal of m) { const k = dayKey(meal.time); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(meal); }

  let longGaps = 0, steadyDays = 0;
  for (const list of byDay.values()) {
    let gaps = 0;
    for (let i = 1; i < list.length; i++) if (new Date(list[i].time) - new Date(list[i - 1].time) > 4 * 3600000) gaps++;
    longGaps += gaps;
    if (list.length >= 3 && gaps === 0) steadyDays++;
  }

  const wins = [];
  if (steadyDays) wins.push(`食間4時間以内で過ごせた日が${steadyDays}日`);
  if (s.length) wins.push(`SOSを開いて立ち止まれた回数が${s.length}回`);
  if (byDay.size) wins.push(`記録した日が${byDay.size}日`);

  return {
    sosCount: s.length,
    hungryCount: s.filter(x => x.likelyHungry).length,
    bingeCount: m.filter(x => x.isBinge).length,
    topDistortions: rank(s, 'distortionIds'),
    topTriggers: rank(m, 'triggers'),
    topCravings: rank(m, 'cravings'),
    longGaps,
    wins,
  };
}
