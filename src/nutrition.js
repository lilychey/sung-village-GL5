// 栄養の目安量（成人女性・日本人の食事摂取基準を参考にした目安）と判定

export const NUTRIENTS = [
  { key: 'carbs', label: '炭水化物', unit: 'g', target: 260, tip: 'おにぎり1個（ご飯150g）を足そう' },
  { key: 'protein', label: 'たんぱく質', unit: 'g', target: 60, tip: 'ゆで卵・納豆・鮭などを1品' },
  { key: 'fat', label: '脂質', unit: 'g', target: 55, tip: 'MCTオイル小さじ1やナッツ少し' },
  { key: 'fiber', label: '食物繊維', unit: 'g', target: 18, tip: 'かぼちゃ・きのこ・海藻を1品' },
  { key: 'iron', label: '鉄', unit: 'mg', target: 10.5, tip: '赤身の魚・あさり・小松菜' },
  { key: 'zinc', label: '亜鉛', unit: 'mg', target: 8, tip: '牛赤身・卵・納豆' },
  { key: 'calcium', label: 'カルシウム', unit: 'mg', target: 650, tip: 'ヨーグルト・小魚・豆腐' },
  { key: 'magnesium', label: 'マグネシウム', unit: 'mg', target: 270, tip: '納豆・ほうれん草・玄米' },
  { key: 'vitB1', label: 'ビタミンB1', unit: 'mg', target: 1.1, tip: '豚肉・玄米' },
  { key: 'vitC', label: 'ビタミンC', unit: 'mg', target: 100, tip: 'いちご・キウイ・ブロッコリー' },
  { key: 'vitD', label: 'ビタミンD', unit: 'µg', target: 8.5, tip: '鮭・いわし缶・きのこ' },
  { key: 'kcal', label: 'エネルギー', unit: 'kcal', target: 2000, tip: '', caloric: true },
];

export const NUTRIENT_KEYS = NUTRIENTS.map(n => n.key);

export const STATUS_LABEL = { ok: 'OK', some: 'あと少し', low: '足りてない' };

export function sumNutrients(meals) {
  const out = {};
  for (const k of NUTRIENT_KEYS) out[k] = 0;
  for (const m of meals || []) {
    const n = m && m.nutrients;
    if (!n) continue;
    for (const k of NUTRIENT_KEYS) {
      const v = Number(n[k]);
      if (Number.isFinite(v) && v > 0) out[k] += v;
    }
  }
  return out;
}

// 7時から22時までを一日として、その時刻までに摂れていればよい割合
export function dayFraction(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  return Math.min(1, Math.max(0.2, (h - 7) / 15));
}

export function statusFor(value, target, fraction) {
  const ratio = (Number(value) || 0) / (target * fraction);
  if (ratio >= 0.9) return 'ok';
  if (ratio >= 0.6) return 'some';
  return 'low';
}

export function localSuggestion(statuses) {
  for (const n of NUTRIENTS) {
    if (n.caloric) continue;
    if (statuses[n.key] === 'low') return n.tip;
  }
  return 'いい感じです。次も主食＋たんぱく質で。';
}

// AIが推定できた栄養素のキー（推定のない食事は数えない）
export function estimatedKeys(meals) {
  const keys = new Set();
  for (const m of meals || []) for (const k of NUTRIENT_KEYS) if (Number.isFinite(Number(m?.nutrients?.[k])) && m?.nutrients?.[k] != null) keys.add(k);
  return keys;
}
