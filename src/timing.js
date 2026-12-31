// 最後の食事からの時間と、空腹かどうかの目安

export function hoursSince(iso, now) {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return null;
  return Math.max(0, (now.getTime() - t) / 3600000);
}

export const HUNGRY_MSG = 'それは過食じゃなくて、体がエネルギーを欲しがっているサインかも。まずおにぎり1個（ご飯ものを）食べよう。';
export const NOT_HUNGRY_MSG = '体はある程度満たされていそう。少しだけ、頭の中の声を一緒に見てみよう。';

export function hungerCheck({ hours, hadStaple }) {
  const likelyHungry = hours === null || hours === undefined || hours >= 3.5 || (!hadStaple && hours >= 2.5);
  return { likelyHungry, message: likelyHungry ? HUNGRY_MSG : NOT_HUNGRY_MSG };
}
