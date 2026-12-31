// 過食の記録の選択肢と、「何を欲していた可能性があるか」の読み取り

export const CRAVING_TYPES = [
  { id: 'sweet', label: '甘いもの' },
  { id: 'carb', label: 'ご飯・パン・麺' },
  { id: 'fatty', label: '脂っこいもの' },
  { id: 'salty', label: 'しょっぱいもの・スナック' },
  { id: 'texture', label: '食感（カリカリ・もちもち）' },
  { id: 'any', label: 'なんでも・手当たり次第' },
];

export const FEELINGS = [
  { id: 'anxious', label: '不安' },
  { id: 'lonely', label: '寂しい' },
  { id: 'bored', label: '退屈' },
  { id: 'tired', label: '疲れ' },
  { id: 'irritated', label: 'イライラ' },
  { id: 'rushed', label: '焦り' },
  { id: 'relieved', label: 'ほっとした' },
];

export const TRIGGERS = [
  { id: 'afterPeople', label: '人と別れた後' },
  { id: 'longGap', label: '食間が空いた' },
  { id: 'premenstrual', label: '生理前' },
  { id: 'shortSleep', label: '寝不足' },
  { id: 'planChange', label: '予定の変更' },
  { id: 'foodInSight', label: '目の前に食べ物' },
  { id: 'forbidden', label: '普段がまんしている食べ物' },
];

const has = (arr, id) => Array.isArray(arr) && arr.includes(id);

export function cravingInsights({ cravings = [], triggers = [], feeling = [], hours = null, statuses = {}, traits = {} } = {}) {
  const out = [];
  const energyFood = has(cravings, 'sweet') || has(cravings, 'carb') || has(cravings, 'any');
  const longGap = (hours != null && hours >= 3.5) || has(triggers, 'longGap');

  if (energyFood && (longGap || statuses.carbs === 'low')) {
    out.push({ text: '食間が空いていたり、今日の炭水化物が少なめでした。体がエネルギーを欲しがっていた可能性があります。', kb: ['regular-eating', 'restraint-binge'] });
  }
  if (statuses.protein === 'low') {
    out.push({ text: '今日はたんぱく質が少なめです。満腹感が続きにくかったかもしれません。', kb: ['protein-satiety'] });
  }
  if (has(cravings, 'sweet') && !longGap && hours != null && hours >= 2) {
    out.push({ text: '甘いものや炭水化物だけの食事のあとは、数時間後に欲求が強まりやすいと言われています。', kb: ['glycemic'] });
  }
  if (has(triggers, 'premenstrual')) {
    out.push({ text: '生理前はホルモンの変化で食欲が強まりやすい時期です。意志の問題ではありません。', kb: ['menstrual'] });
  }
  if (has(triggers, 'shortSleep')) {
    out.push({ text: '寝不足のあとは、食欲のホルモンが変わって炭水化物が欲しくなりやすいです。', kb: ['sleep'] });
  }
  if (has(triggers, 'forbidden')) {
    out.push({ text: '普段がまんしている食べ物ほど、反動で多く食べやすくなります。', kb: ['deprivation-craving', 'restraint-binge'] });
  }
  const negative = feeling.filter(f => f !== 'relieved');
  if (negative.length || has(triggers, 'afterPeople')) {
    out.push({ text: 'つらい気持ちや、人と別れたあとの気持ちのゆれを、食べることでやわらげようとしていた可能性があります。', kb: ['negative-affect'] });
  }
  if (has(cravings, 'sweet') && statuses.magnesium === 'low') {
    out.push({ text: '今日はマグネシウムも少なめです（ただし「チョコ＝マグネシウム不足」は仮説の段階です）。', kb: ['chocolate-magnesium'] });
  }
  if (traits.adhd) {
    out.push({ text: 'ADHDの特性があると、時間の感覚がずれて食事を抜きやすく、衝動的に食べやすいことがあります。タイマーで食べる時間を決めるのが役立ちます。', kb: ['adhd-binge'] });
  }
  if (traits.asd || has(triggers, 'planChange')) {
    out.push({ text: '空腹の感覚がつかみにくいときや、予定が変わった日は、時計を目安に食べると安定しやすいです。', kb: ['autism-interoception'] });
  }
  return out;
}
