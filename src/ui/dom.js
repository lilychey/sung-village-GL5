// 画面づくりの小さな道具。文字は必ず textContent で入れる（AIや保存データをHTMLとして扱わない）
import { RESOURCES, detectRisk } from '../safety.js';
import { knowledgeById, sourceUrl } from '../knowledge.js';
import { foodList, foodNutrients, foodIcon, highlights, mealLabel } from '../nutrition.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function chips(options, selected, onChange, name) {
  const set = new Set(selected || []);
  const box = h('div', { class: 'chips', role: 'group', 'aria-label': name },
    options.map(o => {
      const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(set.has(o.id)) }, o.label);
      b.addEventListener('click', () => {
        set.has(o.id) ? set.delete(o.id) : set.add(o.id);
        b.setAttribute('aria-pressed', String(set.has(o.id)));
        onChange([...set]);
      });
      return b;
    }));
  box.reset = () => {
    set.clear();
    box.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
    onChange([]);
  };
  return box;
}

export function resourcesList() {
  return h('ul', { class: 'resources' }, RESOURCES.map(r =>
    h('li', {}, h('strong', {}, r.name), ' ',
      r.tel ? h('a', { href: 'tel:' + r.tel }, r.tel) : null, ' ',
      h('span', { class: 'muted' }, r.note))));
}

// 危険な言葉を検知したら、画面上部に相談先を出す
// 一度「crisis」になったら、その画面のあいだは消さない。extraText で画面外の入力やAIの返事も見る
export function watchRisk(container, banner, extraText = () => '') {
  let level = null;
  const rank = { distress: 1, crisis: 2 };
  const check = () => {
    const all = [...container.querySelectorAll('textarea, input[type=text]')].map(x => x.value).join('\n') + '\n' + extraText();
    const r = detectRisk(all);
    if (level === 'crisis' || (rank[r] || 0) < (rank[level] || 0) && level) return;
    if (r === level) return;
    level = r;
    banner.replaceChildren();
    banner.hidden = !r;
    if (r === 'crisis') {
      banner.className = 'risk crisis';
      banner.append(h('p', {}, h('strong', {}, 'ひとりで抱えないで。今すぐ話せる相手がいます。')), resourcesList());
    } else if (r === 'distress') {
      banner.className = 'risk';
      banner.append(h('p', {}, 'つらさが続くときは、専門の人に話してみるのも大事な選択肢です。'), h('details', {}, h('summary', {}, '相談先を見る'), resourcesList()));
    }
  };
  container.addEventListener('input', e => {
    if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) check();
  });
  return check;
}

export function sourcesView(ids) {
  const items = (ids || []).map(knowledgeById).filter(Boolean);
  if (!items.length) return null;
  return h('details', { class: 'sources' },
    h('summary', {}, `根拠（${items.length}件）`),
    items.map(k => h('div', { class: 'source' },
      h('p', {}, h('span', { class: 'badge ev-' + k.evidence }, '根拠：' + k.evidence), ' ', k.summary),
      h('ul', {}, k.sources.map(s => h('li', {}, h('a', { href: sourceUrl(s), target: '_blank', rel: 'noopener' }, s.cite)))))));
}

export const NOT_TREATMENT = 'このアプリは治療の代わりではありません。つらさが続くときは、医療機関や相談窓口を頼ってください。';

export function fmtTime(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function fmtHours(hours) {
  if (hours == null) return 'まだ記録がありません';
  const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
  return `${hh}時間${mm}分`;
}

export function localInputValue(date) {
  const p = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

// 1品でとれた栄養を、1つずつ（1日の目安に対する割合つき）
export function foodPanel(food, showCalories = false) {
  const rows = foodNutrients(food, { showCalories });
  return h('div', { class: 'food-panel' },
    h('h4', {}, food.name, food.amount ? h('span', { class: 'muted' }, `（${food.amount}）`) : null),
    rows.length ? h('ul', { class: 'food-rows' }, rows.map(r => h('li', {},
      h('span', { class: 'fr-label' }, r.label),
      h('span', { class: 'bar' }, h('span', { class: 'fill st-ok', style: `width:${Math.min(100, Math.max(2, r.pct))}%` })),
      h('span', { class: 'fr-val' }, r.text, h('span', { class: 'muted' }, ` ${r.pct}%`)))))
      : h('p', { class: 'small muted' }, 'この食べものの栄養は推定できていません。'),
    h('p', { class: 'small muted' }, '％は1日の目安に対する割合です。', food.whole ? '食べたものごとの内訳がないので、1食分の合計です。' : '', 'AIによるだいたいの推定です。'));
}

// 食べもののカード：アイコン・名前・量・強い栄養がパッと見でわかる。押すとくわしく
export function foodCards(foods, showCalories = false) {
  const panel = h('div', { 'aria-live': 'polite' });
  let open = null;
  const cards = foods.map(f => {
    const tags = f.nutrients ? highlights(f) : [];
    const c = h('button', { type: 'button', class: 'food-card', 'aria-pressed': 'false', 'aria-label': `${f.name}${f.amount ? ' ' + f.amount : ''}。${tags.length ? tags.map(t => t.label).join('、') + 'が多い' : ''}` },
      h('span', { class: 'fc-icon', 'aria-hidden': 'true' }, foodIcon(f.name)),
      h('span', { class: 'fc-name' }, f.name),
      f.amount ? h('span', { class: 'fc-amount' }, f.amount) : null,
      tags.length ? h('span', { class: 'fc-tags' }, tags.map(t => h('span', { class: 'tag' }, t.label))) : null);
    if (!f.nutrients || !Object.keys(f.nutrients).length) { c.disabled = true; return c; }
    c.addEventListener('click', () => {
      cards.forEach(x => x.setAttribute('aria-pressed', 'false'));
      if (open === f.id) { open = null; panel.replaceChildren(); return; }
      open = f.id; c.setAttribute('aria-pressed', 'true');
      panel.replaceChildren(foodPanel(f, showCalories));
    });
    return c;
  });
  return h('div', { class: 'food-picker' }, h('div', { class: 'food-grid' }, cards), panel);
}
export const foodPicker = foodCards;

// 1食ぶんの食べもの（内訳がなければ、メモを1品として見せる）
export function mealFoods(meal) {
  const f = foodList([meal]);
  if (f.length) return f;
  return meal?.text ? [{ id: (meal.id || meal.time) + '#memo', name: meal.text, amount: '', nutrients: null, time: meal.time }] : [];
}

// 1日の食べたもの：時間ごとに並べる
export function mealTimeline(meals, showCalories = false) {
  const sorted = [...(meals || [])].sort((a, b) => new Date(a.time) - new Date(b.time));
  return h('div', { class: 'timeline' }, sorted.map(m => {
    const foods = mealFoods(m);
    if (!foods.length) return null;
    const d = new Date(m.time);
    return h('div', { class: 'tl-meal' },
      h('p', { class: 'tl-head' }, h('strong', {}, mealLabel(m.time)), ` ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, m.isBinge ? h('span', { class: 'muted small' }, '　過食の記録') : null),
      foodCards(foods, showCalories));
  }));
}

// 1食の「栄養の内訳」：食べものがパッと見で並び、押すと1品ずつの栄養
export function breakdownView(meal, showCalories = false) {
  const foods = mealFoods(meal);
  if (!foods.length) return null;
  return h('div', { class: 'breakdown' }, foodCards(foods, showCalories),
    foods.some(f => f.nutrients) ? h('p', { class: 'small muted' }, '食べものを押すと、その1品でとれた栄養が見られます。') : null);
}
