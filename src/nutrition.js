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

// 「今日の栄養は？」のような問いかけか（声や文章から）
export function isNutritionQuery(text) {
  const t = String(text ?? '').replace(/\s/g, '');
  if (/栄養(ドリンク|剤|補助)/.test(t)) return false;
  return /(今日|きょう).*(栄養|足り|何食べ|なに食べ)|栄養.*(状態|どう|足り|教え|おしえ|は[？?]?$)|足り(てない|ない|てる).*[？?]|(何|なに)が足り|足りない栄養/.test(t);
}

// 今日の栄養の状態を、ことばで伝える（カロリーは設定がオンのときだけ）
export function nutritionReport(st, { showCalories = false } = {}) {
  if (!st?.meals?.length) return { text: '今日はまだ記録がないよ。食べたものを送ってくれたら、足りているものを見ていくね。', suggestion: '主食＋たんぱく質を、3〜4時間おきに。' };
  if (!st.known?.size) return { text: '記録はできているよ。栄養の推定は、AIにつながると出せるようになるよ。', suggestion: '主食＋たんぱく質を、3〜4時間おきに。' };
  const pick = s => NUTRIENTS.filter(n => !n.caloric && st.known.has(n.key) && st.statuses[n.key] === s).map(n => n.label);
  const low = pick('low'), some = pick('some'), ok = pick('ok');
  const lines = [];
  if (ok.length) lines.push(`しっかりとれているもの：${ok.join('、')}`);
  if (some.length) lines.push(`あと少し：${some.join('、')}`);
  if (low.length) lines.push(`まだ足りていないもの：${low.join('、')}`);
  if (showCalories && st.known.has('kcal')) lines.push(`ここまでのエネルギー：${Math.round(st.total?.kcal || 0)}kcal`);
  lines.push('（時刻に合わせた目安と比べた、だいたいの推定です）');
  const firstSome = NUTRIENTS.find(n => !n.caloric && st.known.has(n.key) && st.statuses[n.key] === 'some');
  return { text: '今日の栄養（ここまで）\n' + lines.join('\n'), suggestion: low.length || !firstSome ? localSuggestion(st.statuses) : firstSome.tip };
}
