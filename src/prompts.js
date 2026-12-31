// AI へのプロンプト組み立てと、返答の検証
import { NUTRIENTS, NUTRIENT_KEYS } from './nutrition.js';
import { DISTORTIONS } from './distortions.js';

function fmtToday(today) {
  return NUTRIENTS.filter(n => !n.caloric)
    .map(n => `${n.label}: ${Math.round((Number(today?.[n.key]) || 0) * 10) / 10}${n.unit}（1日の目安 ${n.target}${n.unit}）`)
    .join('\n');
}

export function buildMealMessages({ coach, meal, today, showCalories }) {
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
    `返答は次の JSON だけにしてください（前後に文章を書かない）: {"nutrients": {${keys} のうち推定できたもの: 数値}, "feedback": "文章", "suggestion": "文章"}`,
  ].join('\n');
  const user = [
    `食べた時刻: ${meal.time}`,
    `内容メモ: ${meal.text || '（なし。写真を見てください）'}`,
    meal.mood != null ? `そわそわ度: ${meal.mood}/10` : '',
    meal.thought ? `その時の気持ち・考え: ${meal.thought}` : '',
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

export function parseMealResult(text) {
  const raw = String(text ?? '');
  const obj = firstJsonObject(raw);
  if (!obj || typeof obj !== 'object') {
    return { nutrients: null, feedback: raw.trim() || '記録しました。', suggestion: '' };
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
  };
}

export function buildSosMessages({ coach, history, context }) {
  const picked = DISTORTIONS.filter(d => (context?.distortionIds || []).includes(d.id));
  const system = [
    coach,
    '---',
    'いま相手は「そわそわ」（過食の衝動）の真っ最中で、アプリのSOS画面からあなたと話しています。',
    context?.hours != null ? `最後に食べてから約${Math.round(context.hours * 10) / 10}時間です。` : '最後に食べた時刻はわかりません。',
    picked.length ? `本人が気づいた考えのくせ: ${picked.map(d => `${d.name}（${d.example}）`).join('、')}` : '',
    '一緒に別の見方を探してください。1〜3文で返し、最後は質問を1つにしてください。',
  ].filter(Boolean).join('\n');
  return { system, messages: history.slice() };
}
