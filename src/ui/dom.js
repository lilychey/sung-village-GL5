// 画面づくりの小さな道具。文字は必ず textContent で入れる（AIや保存データをHTMLとして扱わない）
import { RESOURCES, detectRisk } from '../safety.js';
import { knowledgeById, sourceUrl } from '../knowledge.js';
import { itemRows } from '../nutrition.js';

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

// 1食の「栄養の内訳」：食べたものごとに、どの栄養がどれくらいか
export function breakdownView(meal, showCalories = false) {
  const rows = itemRows(meal, { showCalories });
  if (!rows.length) return null;
  return h('details', { class: 'breakdown' },
    h('summary', {}, '栄養の内訳'),
    h('ul', {}, rows.map(r => h('li', {},
      h('strong', {}, r.name), r.amount ? h('span', { class: 'muted' }, `（${r.amount}）`) : null,
      h('br'), h('span', { class: 'small' }, r.text)))),
    rows.some(r => r.whole) ? h('p', { class: 'small muted' }, '食べたものごとの内訳はなく、1食分の合計です。') : null,
    h('p', { class: 'small muted' }, 'AIによるだいたいの推定です。'));
}
