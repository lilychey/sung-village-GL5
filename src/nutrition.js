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

// ---- 食べたものごとの栄養（内訳） ----
const cleanNums = n => {
  const out = {};
  if (n && typeof n === 'object') for (const k of NUTRIENT_KEYS) if (typeof n[k] === 'number' && Number.isFinite(n[k]) && n[k] >= 0) out[k] = n[k];
  return out;
};

// AIが返した内訳を、名前のある・数値が正しいものだけに整える（最大20品）
export function cleanItems(items) {
  if (!Array.isArray(items)) return [];
  const out = [];
  for (const it of items) {
    if (!it || typeof it !== 'object' || typeof it.name !== 'string' || !it.name.trim()) continue;
    out.push({ name: it.name.trim().slice(0, 40), amount: typeof it.amount === 'string' ? it.amount.trim().slice(0, 20) : '', nutrients: cleanNums(it.nutrients) });
    if (out.length >= 20) break;
  }
  return out;
}

export function fmtAmount(v) {
  if (v >= 10) return String(Math.round(v));
  if (v >= 1) return String(Math.round(v * 10) / 10);
  return String(Math.round(v * 100) / 100);
}

// 1食の内訳を表示用の行に。内訳がなければ1食全体を1行に
export function itemRows(meal, { showCalories = false } = {}) {
  const items = meal?.items?.length ? meal.items : meal?.nutrients && Object.keys(meal.nutrients).length ? [{ name: meal.text || '食事', amount: '', nutrients: meal.nutrients, whole: true }] : [];
  return items.map(it => ({
    name: it.name, amount: it.amount || '', whole: !!it.whole,
    text: NUTRIENTS.filter(n => (!n.caloric || showCalories) && it.nutrients?.[n.key] > 0)
      .map(n => `${n.label} ${fmtAmount(it.nutrients[n.key])}${n.unit === 'kcal' ? 'kcal' : n.unit}`).join('、') || '（推定なし）',
  }));
}

// ある栄養素を、今日どの食べものからとったか（多い順）
export function contributions(meals, key) {
  const out = [];
  for (const m of meals || []) {
    if (m.items?.length) {
      for (const it of m.items) if (it.nutrients?.[key] > 0) out.push({ name: it.name, amount: it.amount || '', value: it.nutrients[key], time: m.time, whole: false });
    } else if (m.nutrients?.[key] > 0) {
      out.push({ name: m.text || '食事', amount: '', value: m.nutrients[key], time: m.time, whole: true });
    }
  }
  return out.sort((a, b) => b.value - a.value);
}

// 食べたものを1品ずつの一覧に（内訳がない食事は1食分を1品として）
export function foodList(meals) {
  const out = [];
  for (const m of meals || []) {
    const base = m.id || m.time;
    if (m.items?.length) m.items.forEach((it, i) => out.push({ id: `${base}#${i}`, name: it.name, amount: it.amount || '', nutrients: it.nutrients || {}, time: m.time, whole: false }));
    else if (m.nutrients && Object.keys(m.nutrients).length) out.push({ id: `${base}#all`, name: m.text || '食事', amount: '', nutrients: m.nutrients, time: m.time, whole: true });
  }
  return out;
}

// 1品でとれた栄養を、1日の目安に対する割合が大きい順に
export function foodNutrients(food, { showCalories = false } = {}) {
  return NUTRIENTS.filter(n => (!n.caloric || showCalories) && food?.nutrients?.[n.key] > 0)
    .map(n => {
      const v = food.nutrients[n.key];
      return { key: n.key, label: n.label, value: v, unit: n.unit, pct: Math.round((v / n.target) * 100), text: `${fmtAmount(v)}${n.unit}` };
    })
    .sort((a, b) => b.pct - a.pct);
}

// ---- パッと見用 ----
const ICONS = [
  [/おにぎり/, '🍙'], [/ご飯|ごはん|白米|玄米|米|丼|雑炊|おかゆ|カレー/, '🍚'], [/パン|トースト|サンド|ベーグル/, '🍞'],
  [/うどん|そば|ラーメン|パスタ|スパゲ|麺|焼きそば/, '🍜'], [/卵|たまご|玉子/, '🥚'],
  [/鮭|さけ|魚|さば|いわし|まぐろ|刺身|ツナ|あさり|しらす|えび/, '🐟'], [/肉|豚|牛|鶏|ハム|ソーセージ|ベーコン|唐揚げ|から揚げ|ハンバーグ|生姜焼/, '🍖'],
  [/納豆|豆腐|豆乳|大豆|みそ汁|味噌汁/, '🫘'], [/ヨーグルト|牛乳|ミルク|チーズ/, '🥛'],
  [/チョコ/, '🍫'], [/クッキー|ビスケット|お菓子|菓子|ケーキ|ドーナツ|せんべい|ポテチ|スナック|アイス/, '🍪'],
  [/バナナ/, '🍌'], [/りんご|みかん|いちご|キウイ|果物|フルーツ|ぶどう|オレンジ/, '🍎'],
  [/サラダ|野菜|小松菜|ほうれん草|ブロッコリー|キャベツ|トマト|にんじん|おひたし|きのこ|海藻|わかめ|かぼちゃ/, '🥬'],
  [/コーヒー|紅茶|お茶|ラテ|ティー/, '☕'], [/ナッツ|アーモンド|くるみ/, '🥜'], [/オイル|油/, '🫒'],
];
export function foodIcon(name) {
  const t = String(name ?? '');
  for (const [re, icon] of ICONS) if (re.test(t)) return icon;
  return '🍽️';
}

// その1品が強い栄養（1日の目安の10%以上、最大3つ）
export function highlights(food, { max = 3, min = 10 } = {}) {
  return foodNutrients(food).filter(r => r.pct >= min).slice(0, max);
}

export function mealLabel(iso) {
  const h = new Date(iso).getHours();
  if (h >= 4 && h < 10) return '朝';
  if (h >= 10 && h < 14) return '昼';
  if (h >= 14 && h < 17) return '間食';
  if (h >= 17 && h < 22) return '夜';
  return '夜食';
}
