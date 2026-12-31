// AI へのプロンプト組み立てと、返答の検証
import { NUTRIENTS, NUTRIENT_KEYS } from './nutrition.js';
import { DISTORTIONS } from './distortions.js';
import { KNOWLEDGE, knowledgeForPrompt } from './knowledge.js';
import { CRAVING_TYPES, FEELINGS, TRIGGERS, BODY_SIGNS } from './craving.js';

const labels = (list, ids) => list.filter(x => (ids || []).includes(x.id)).map(x => x.label).join('、');

export function traitsPrompt(traits) {
  const t = [];
  if (traits?.adhd) t.push('本人はADHDの特性があると言っています。短く、1つずつ、すぐできる行動を。タイマーや時間を決める工夫をすすめてください。');
  if (traits?.asd) t.push('本人はASDの特性があると言っています。具体的で曖昧さのない言葉を使い、比喩や遠回しな言い方を避けてください。空腹の感覚より時計を目安にすることをすすめてください。');
  return t.join('\n');
}

function fmtToday(today) {
  return NUTRIENTS.filter(n => !n.caloric)
    .map(n => `${n.label}: ${Math.round((Number(today?.[n.key]) || 0) * 10) / 10}${n.unit}（1日の目安 ${n.target}${n.unit}）`)
    .join('\n');
}

export function buildMealMessages({ coach, meal, today, showCalories, traits = {}, insights = [] }) {
  const keys = NUTRIENT_KEYS.map(k => `"${k}"`).join(', ');
  const units = NUTRIENTS.map(n => `${n.key}=${n.label}(${n.unit})`).join(', ');
  const system = [
    coach,
    '---',
    'あなたはアプリの中で、食事の記録にフィードバックします。',
    '写真とメモから、この1食の栄養素量を推定してください。わからない項目は省いてかまいません。',
    `使うキーと単位: ${units}`,
    'feedback は2〜4文。まずできたことを褒め、責めない。',
    'suggestion は「次に何を食べるといいか」を具体的な食べ物で1つ、1文で。',
    showCalories
      ? 'カロリーに触れてもよいが、量を責める言い方はしない。'
      : 'feedback と suggestion ではカロリー・体重・「摂りすぎ」に触れないこと。',
    traitsPrompt(traits),
    '過食の記録のときは、食べたものの種類・前の気持ち・きっかけから「何を欲していた可能性があるか」を、断定せず「〜の可能性」として1つ伝えてください。',
    '食べ合わせ（鉄とビタミンC、鉄と紅茶・コーヒー、鉄とカルシウムなど）で改善できる点があれば1つ伝えてください。',
    '根拠は次の根拠データベースの項目だけを使い、使った項目の id を sources に入れてください。データベースにないことを事実として言わないでください。根拠が「仮説」の項目は、仮説だとわかるように伝えてください。',
    '根拠データベース:',
    knowledgeForPrompt(),
    `返答は次の JSON だけにしてください（前後に文章を書かない）: {"nutrients": {${keys} のうち推定できたもの: 数値}, "feedback": "文章", "suggestion": "文章", "sources": ["根拠データベースの id"]}`,
  ].join('\n');
  const user = [
    `食べた時刻: ${meal.time}`,
    `内容メモ: ${meal.text || '（なし。写真を見てください）'}`,
    meal.mood != null ? `そわそわ度: ${meal.mood}/10` : '',
    meal.thought ? `その時の気持ち・考え: ${meal.thought}` : '',
    meal.isBinge ? '※本人はこれを「過食だった」と記録しています。' : '',
    meal.cravings?.length ? `欲しかったものの種類: ${labels(CRAVING_TYPES, meal.cravings)}` : '',
    meal.feeling?.length || meal.feelingText ? `食べる前の気持ち: ${[labels(FEELINGS, meal.feeling), meal.feelingText].filter(Boolean).join('、')}` : '',
    meal.triggers?.length ? `きっかけ: ${labels(TRIGGERS, meal.triggers)}` : '',
    meal.body?.length ? `体の感じ: ${labels(BODY_SIGNS, meal.body)}（つらさを受け止め、しくみを根拠つきで、次の食事を減らさない方向で伝えてください）` : '',
    insights.length ? 'アプリが記録から読み取った候補:\n' + insights.map(i => `- ${i.text}（根拠: ${i.kb.join(', ')}）`).join('\n') : '',
    '',
    'この食事の前までの今日の合計:',
    fmtToday(today),
  ].filter(Boolean).join('\n');
  return { system, messages: [{ role: 'user', content: user }] };
}

function firstJsonObject(text) {
  const start = text.indexOf('{');
  if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
    }
  }
  return null;
}

const KNOWN = new Set(KNOWLEDGE.map(k => k.id));

export function parseMealResult(text) {
  const raw = String(text ?? '');
  const obj = firstJsonObject(raw);
  if (!obj || typeof obj !== 'object') {
    // 途中で切れたJSONは、そのまま見せない
    const fb = raw.match(/"feedback"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1];
    const text = raw.includes('{') ? (fb ? fb.replace(/\\n/g, '\n') : '記録しました。うまく読み取れなかったので、栄養の推定はお休みです。') : raw.trim();
    return { nutrients: null, feedback: text || '記録しました。', suggestion: '', sources: [] };
  }
  let nutrients = null;
  if (obj.nutrients && typeof obj.nutrients === 'object') {
    nutrients = {};
    for (const k of NUTRIENT_KEYS) {
      const v = obj.nutrients[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) nutrients[k] = v;
    }
    if (!Object.keys(nutrients).length) nutrients = null;
  }
  return {
    nutrients,
    feedback: typeof obj.feedback === 'string' && obj.feedback.trim() ? obj.feedback.trim() : '記録しました。',
    suggestion: typeof obj.suggestion === 'string' ? obj.suggestion.trim() : '',
    sources: Array.isArray(obj.sources) ? [...new Set(obj.sources.filter(id => KNOWN.has(id)))] : [],
  };
}

export function buildSosMessages({ coach, history, context, traits = {} }) {
  const picked = DISTORTIONS.filter(d => (context?.distortionIds || []).includes(d.id));
  const system = [
    coach,
    '---',
    'いま相手は「そわそわ」（過食の衝動）の真っ最中で、アプリのSOS画面からあなたと話しています。',
    context?.hours != null ? `最後に食べてから約${Math.round(context.hours * 10) / 10}時間です。` : '最後に食べた時刻はわかりません。',
    picked.length ? `本人が気づいた考えのくせ: ${picked.map(d => `${d.name}（${d.example}）`).join('、')}` : '',
    traitsPrompt(traits),
    '根拠を伝えるときは次の根拠データベースだけを使い、文末に [id] の形で示してください。',
    knowledgeForPrompt(),
    '一緒に別の見方を探してください。1〜3文で返し、最後は質問を1つにしてください。',
  ].filter(Boolean).join('\n');
  return { system, messages: history.slice() };
}
