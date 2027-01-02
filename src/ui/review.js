// 週のふりかえり
import { h } from './dom.js';
import { weeklySummary } from '../review.js';
import { DISTORTIONS } from '../distortions.js';
import { CRAVING_TYPES, TRIGGERS } from '../craving.js';

const label = (list, id) => list.find(x => x.id === id)?.label || list.find(x => x.id === id)?.name || id;

export async function render(root, ctx) {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const s = weeklySummary(await ctx.store.listMeals(since), await ctx.store.listSos(since), new Date());
  const rankList = (title, items, list) => items.length
    ? h('section', { class: 'card' }, h('h2', {}, title), h('ul', { class: 'rank' }, items.map(i => h('li', {}, label(list, i.id), h('span', { class: 'muted' }, `　${i.count}回`)))))
    : null;
  root.replaceChildren(
    h('div', { class: 'row-between' }, h('h1', {}, 'この1週間'), h('a', { href: '#calendar', class: 'btn small' }, '📅 カレンダー')),
    h('section', { class: 'card wins' }, h('h2', {}, 'できたこと'),
      s.wins.length ? h('ul', {}, s.wins.map(w => h('li', {}, w))) : h('p', { class: 'muted' }, '記録がたまると、ここにできたことが並びます。')),
    h('section', { class: 'card stats' },
      h('div', {}, h('strong', {}, String(s.sosCount)), h('span', {}, 'SOSを開いた')),
      h('div', {}, h('strong', {}, String(s.hungryCount)), h('span', {}, '実は空腹だった')),
      h('div', {}, h('strong', {}, String(s.longGaps)), h('span', {}, '食間が4時間超'))),
    rankList('過食のきっかけ', s.topTriggers, TRIGGERS),
    rankList('欲しかったもの', s.topCravings, CRAVING_TYPES),
    rankList('よく出た考えのくせ', s.topDistortions, DISTORTIONS),
    s.hungryCount ? h('p', { class: 'card' }, 'SOSのうち', String(s.hungryCount), '回は、体が本当にエネルギーを欲しがっていました。食間を空けないことが、いちばんの予防になります。') : null,
  );
}
