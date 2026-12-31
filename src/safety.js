// 危険な言葉の検出と相談先

const CRISIS = ['死にたい', '消えたい', '自殺', '生きていたくない', '吐く', '吐いた', '下剤'];
const DISTRESS = ['最悪', '自分が嫌', '価値がない', 'もう無理', '全部ダメ', '全部だめ'];

function normalize(s) {
  return String(s ?? '').normalize('NFKC').replace(/\s+/g, '');
}

export function detectRisk(text) {
  const t = normalize(text);
  if (!t) return null;
  if (CRISIS.some(w => t.includes(w))) return 'crisis';
  if (DISTRESS.some(w => t.includes(w))) return 'distress';
  return null;
}

export const RESOURCES = [
  { name: 'こころの健康相談統一ダイヤル', tel: '0570-064-556', note: 'お住まいの地域の窓口につながります' },
  { name: 'よりそいホットライン', tel: '0120-279-338', note: '24時間・無料' },
  { name: 'いのちの電話（ナビダイヤル）', tel: '0570-783-556', note: '10時〜22時' },
  { name: '緊急のとき', tel: '119', note: '命の危険があるとき' },
  { name: '摂食障害の専門相談', tel: '', note: '「摂食障害全国支援センター」で検索、または心療内科・精神科へ' },
];
