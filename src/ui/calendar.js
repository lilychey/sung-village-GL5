// カレンダー：日々の記録をふりかえる（責めるためではなく、パターンに気づくため）
import { h, fmtTime, sourcesView, breakdownView } from './dom.js';
import { monthGrid, dayKey, groupByDay } from '../calendar.js';
import { CRAVING_TYPES, FEELINGS, TRIGGERS, BODY_SIGNS } from '../craving.js';

const labels = (list, ids) => (ids || []).map(id => list.find(x => x.id === id)?.label).filter(Boolean).join('・');
const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

export async function render(root, ctx) {
  const { store } = ctx;
  const today = new Date();
  let y = today.getFullYear(), mo = today.getMonth();
  let selected = dayKey(today.toISOString());
  const title = h('h2', { class: 'cal-title' });
  const grid = h('div', { class: 'cal-grid', role: 'grid' });
  const detail = h('section', { class: 'cal-detail', 'aria-live': 'polite' });
  let byDay = {};

  async function load() {
    const now = new Date();
    selected = y === now.getFullYear() && mo === now.getMonth() ? dayKey(now.toISOString()) : dayKey(new Date(y, mo, 1).toISOString());
    const from = new Date(y, mo, 1), to = new Date(y, mo + 1, 1);
    const inMonth = x => { const t = new Date(x.time); return t >= from && t < to; };
    const iso = from.toISOString();
    const [meals, sos, chats] = await Promise.all([store.listMeals(iso), store.listSos(iso), store.listChats ? store.listChats(iso) : []]);
    byDay = groupByDay({ meals: meals.filter(inMonth), sos: sos.filter(inMonth), chats: chats.filter(inMonth) });
    draw();
  }

  function draw() {
    title.textContent = `${y}年${mo + 1}月`;
    const todayKey = dayKey(new Date().toISOString());
    grid.replaceChildren(
      ...WEEK.map(w => h('div', { class: 'cal-head', role: 'columnheader' }, w)),
      ...monthGrid(y, mo).map(c => {
        if (!c) return h('div', { class: 'cal-cell empty' });
        const b = byDay[c.key];
        const marks = b ? [
          b.meals.length ? h('span', { class: 'mk meal', 'aria-label': `食事${b.meals.length}回` }, '●', String(b.meals.length)) : null,
          b.binge ? h('span', { class: 'mk binge', 'aria-label': `過食の記録${b.binge}回` }, '◇') : null,
          b.sos.length ? h('span', { class: 'mk sos', 'aria-label': `SOS${b.sos.length}回` }, '★') : null,
        ] : [];
        return h('button', {
          type: 'button', class: 'cal-cell' + (c.key === todayKey ? ' today' : '') + (c.key === selected ? ' sel' : ''),
          'aria-pressed': String(c.key === selected), 'aria-label': `${mo + 1}月${c.day}日`,
          onclick: () => { selected = c.key; draw(); },
        }, h('span', { class: 'cal-day' }, String(c.day)), h('span', { class: 'marks' }, marks));
      }));
    showDay();
  }

  function showDay() {
    const b = byDay[selected];
    const [yy, mm, dd] = selected.split('-').map(Number);
    const head = h('h3', {}, `${mm}月${dd}日`);
    if (!b || (!b.meals.length && !b.sos.length && !b.chats.length)) {
      detail.replaceChildren(head, h('p', { class: 'muted' }, yy && new Date(yy, mm - 1, dd) > new Date() ? 'まだ先の日です。' : 'この日の記録はありません。記録がない日があっても大丈夫。'));
      return;
    }
    detail.replaceChildren(...[head,
      b.meals.length ? h('div', {}, h('h4', {}, `食事の記録（${b.meals.length}回）`),
        ...b.meals.map(m => h('article', { class: 'card meal' },
          h('p', { class: 'small muted' }, fmtTime(m.time), m.isBinge ? '・過食の記録' : ''),
          m.text ? h('p', {}, m.text) : null,
          m.isBinge ? h('p', { class: 'small' }, [
            m.cravings?.length ? '欲しかったもの：' + labels(CRAVING_TYPES, m.cravings) : '',
            m.feeling?.length ? '　気持ち：' + labels(FEELINGS, m.feeling) : '',
            m.triggers?.length ? '　きっかけ：' + labels(TRIGGERS, m.triggers) : '',
          ].join('')) : null,
          m.body?.length ? h('p', { class: 'small' }, '体の感じ：', labels(BODY_SIGNS, m.body)) : null,
          m.feedback ? h('div', { class: 'coach' }, h('strong', {}, 'ミナ'), h('p', {}, m.feedback)) : null,
          breakdownView(m, ctx.settings?.showCalories),
          sourcesView(m.sources)))) : null,
      b.sos.length ? h('div', {}, h('h4', {}, `SOSを開いた（${b.sos.length}回）`),
        h('p', { class: 'small' }, 'そわそわしたときに立ち止まれた日です。'),
        h('ul', {}, b.sos.map(s => h('li', { class: 'small' }, fmtTime(s.time), s.after ? '　' + s.after : '')))) : null,
      b.chats.length ? h('details', {}, h('summary', {}, `ミナとの会話（${b.chats.length}件）`),
        ...b.chats.map(c => h('p', { class: 'small' }, (c.role === 'user' ? 'わたし：' : 'ミナ：'), c.text || '（写真）'))) : null].filter(Boolean));
  }

  const prev = h('button', { type: 'button', class: 'btn small', 'aria-label': '前の月' }, '‹ 前の月');
  const next = h('button', { type: 'button', class: 'btn small', 'aria-label': '次の月' }, '次の月 ›');
  prev.addEventListener('click', () => { mo--; if (mo < 0) { mo = 11; y--; } load(); });
  next.addEventListener('click', () => { mo++; if (mo > 11) { mo = 0; y++; } load(); });

  root.replaceChildren(
    h('div', { class: 'row-between' }, h('h1', {}, 'カレンダー'), h('a', { href: '#review', class: 'small' }, '1週間のまとめ')),
    h('div', { class: 'cal-nav' }, prev, title, next),
    grid,
    h('p', { class: 'small muted legend' }, '● 食事の記録　◇ 過食の記録　★ SOSを開いた'),
    h('p', { class: 'small muted' }, '過食の印は、責めるためではなく、いつ・どんなときに起きやすいかに気づくためのものです。'),
    detail);
  await load();
}
