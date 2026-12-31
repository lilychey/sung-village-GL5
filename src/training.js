// 悩みに合わせた筋トレ・体を動かすメニュー
// 運動は「食べた分を消すため」ではなく、体と気分を楽にするために使う（compulsive-exercise）

export const CONCERNS = [
  { id: 'posture', label: '猫背・姿勢' },
  { id: 'neck', label: '肩こり・首' },
  { id: 'back', label: '腰の重さ・痛み' },
  { id: 'bloating', label: 'お腹の張り・便秘' },
  { id: 'legs', label: '足のむくみ' },
  { id: 'mood', label: '気分の落ち込み' },
  { id: 'anxious', label: '不安・そわそわ' },
  { id: 'sleep', label: '眠りが浅い' },
  { id: 'pms', label: '生理前の不調' },
  { id: 'strength', label: '体力・筋力をつけたい' },
];

// intensity: gentle = 疲れていても・食後でもできる / moderate = 少しきつい
export const EXERCISES = [
  { id: 'walk', name: '食後のゆっくり散歩', how: '話せるくらいのペースで歩く。家の中を歩くのでもOK。', dose: '10〜15分', intensity: 'gentle', effect: '腸のガスが動きやすくなり、張りが和らぐ。気分転換にもなる。', kb: ['activity-gas'] },
  { id: 'belly-breath', name: 'お腹でゆっくり呼吸', how: '仰向けで膝を立て、片手をお腹に。鼻から4秒吸ってお腹をふくらませ、口から6秒かけて吐く。', dose: '5〜10回', intensity: 'gentle', effect: '胸で浅く息をするくせがゆるみ、お腹が前に押し出されにくくなる。気持ちも落ち着く。', kb: ['abdominophrenic'] },
  { id: 'knee-hug', name: '膝かかえ', how: '仰向けで両膝を胸に引き寄せ、ゆっくり左右にゆらす。', dose: '30秒×2', intensity: 'gentle', effect: 'お腹と腰まわりの力が抜けて楽になる。', kb: [] },
  { id: 'cat-cow', name: '背中の丸め・反らし', how: '四つ這いで、吐きながら背中を丸め、吸いながらゆっくり反らす。', dose: '8回', intensity: 'gentle', effect: '背中と腰がほぐれ、こわばりが和らぐ。', kb: ['back-exercise'] },
  { id: 'bird-dog', name: '手足のばし（バードドッグ）', how: '四つ這いで、右手と左足をまっすぐ伸ばして3秒止める。反対も。', dose: '左右5回ずつ', intensity: 'gentle', effect: '腰を支えるお腹と背中の筋肉がつく。', kb: ['back-exercise'] },
  { id: 'glute-bridge', name: 'お尻上げ（ブリッジ）', how: '仰向けで膝を立て、お尻をゆっくり持ち上げて2秒止め、ゆっくり下ろす。', dose: '10回×2', intensity: 'gentle', effect: 'お尻と太ももの裏がきたえられ、腰の負担が減る。', kb: ['back-exercise'] },
  { id: 'towel-row', name: '肩甲骨よせ', how: 'タオルの両端を持って腕を前に伸ばし、肘を後ろに引いて肩甲骨を寄せる。', dose: '10回×2', intensity: 'gentle', effect: '背中の上の筋肉が働き、肩が前に巻きにくくなる。', kb: ['neck-strength'] },
  { id: 'wall-angel', name: '壁に背中をつけて腕の上げ下ろし', how: '壁にかかと・お尻・背中・頭をつけ、肘を曲げた腕を壁に沿って上下させる。', dose: '8回', intensity: 'gentle', effect: '胸が開き、背すじを伸ばす感覚がつかみやすい。', kb: [] },
  { id: 'shrug', name: 'ペットボトルで肩すくめ', how: '水の入ったペットボトルを両手に持ち、肩を耳に近づけてゆっくり下ろす。', dose: '12回×2', intensity: 'moderate', effect: '首・肩の筋肉がきたえられ、こりや痛みが減る。', kb: ['neck-strength'] },
  { id: 'lateral-raise', name: 'ペットボトルで腕を横に上げる', how: '肘を少し曲げ、肩の高さまで横に上げてゆっくり下ろす。', dose: '10回×2', intensity: 'moderate', effect: '肩まわりの筋肉がつき、肩こりが減る。', kb: ['neck-strength'] },
  { id: 'calf-raise', name: 'かかと上げ', how: '壁や椅子に手を添えて、かかとをゆっくり上げて下ろす。', dose: '15回×2', intensity: 'gentle', effect: 'ふくらはぎのポンプが働き、足にたまった水分が戻りやすい。', kb: ['leg-swelling'] },
  { id: 'ankle-pump', name: '座ったまま足首の曲げ伸ばし', how: '椅子に座ったまま、つま先を上げ下げする。', dose: '20回', intensity: 'gentle', effect: '長く座っている日の足のむくみを防ぐ。', kb: ['leg-swelling'] },
  { id: 'legs-up', name: '足を高くして休む', how: '仰向けで、足をクッションや壁にのせる。', dose: '5〜10分', intensity: 'gentle', effect: '重力で足にたまった水分が戻りやすい。', kb: ['edema-basics'] },
  { id: 'chair-squat', name: '椅子スクワット', how: '椅子の前に立ち、お尻を後ろに引いて座る直前まで下ろし、立ち上がる。', dose: '10回×2', intensity: 'moderate', effect: '太もも・お尻の大きな筋肉が働く。気分の落ち込みや睡眠にも良い。', kb: ['rt-depression', 'rt-sleep'] },
  { id: 'wall-pushup', name: '壁腕立て', how: '壁に手をつき、体をまっすぐにして肘を曲げ伸ばしする。', dose: '10回×2', intensity: 'gentle', effect: '胸と腕の筋肉がつく。手軽にできる筋トレ。', kb: ['rt-depression'] },
  { id: 'child-pose', name: 'こどものポーズ', how: '正座から上体を前に倒し、腕を前に伸ばしておでこを床に。ゆっくり呼吸。', dose: '30秒〜1分', intensity: 'gentle', effect: '腰とお腹がゆるみ、気持ちが落ち着く。', kb: [] },
];

const BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

const PLAN = {
  posture: { ex: ['towel-row', 'wall-angel', 'bird-dog'], text: '背中の上の筋肉を使うと、肩が前に巻きにくくなります。', kb: ['neck-strength'] },
  neck: { ex: ['shrug', 'lateral-raise', 'towel-row'], text: '首・肩の筋トレを続けると、こりや痛みが減ることが研究で示されています。', kb: ['neck-strength'] },
  back: { ex: ['cat-cow', 'bird-dog', 'glute-bridge'], text: '長く続く腰の痛みには、運動が痛みを和らげます。種類より続けることが大事。', kb: ['back-exercise'] },
  bloating: { ex: ['walk', 'belly-breath', 'knee-hug'], text: '軽く動くと腸のガスが出やすくなり、張りが和らぎます。', kb: ['activity-gas', 'bloating-basics'] },
  legs: { ex: ['calf-raise', 'ankle-pump', 'legs-up'], text: 'ふくらはぎは水分を押し上げるポンプ。動かすとむくみが引きやすいです。', kb: ['leg-swelling'] },
  mood: { ex: ['chair-squat', 'wall-pushup', 'walk'], text: '筋トレは気分の落ち込みを和らげます。強さや量より、続けることが大事。', kb: ['rt-depression'] },
  anxious: { ex: ['belly-breath', 'wall-pushup', 'child-pose'], text: '筋トレは不安を和らげます。そわそわしたときは、呼吸と軽い動きから。', kb: ['rt-anxiety'] },
  sleep: { ex: ['chair-squat', 'glute-bridge', 'belly-breath'], text: '筋トレを続けると、よく眠れた感じが良くなります。寝る直前は軽いものに。', kb: ['rt-sleep'] },
  pms: { ex: ['walk', 'child-pose', 'cat-cow'], text: '運動は生理前の不調を和らげる可能性があります（研究の質はまだ高くない）。', kb: ['exercise-pms', 'menstrual-fluid'] },
  strength: { ex: ['chair-squat', 'wall-pushup', 'glute-bridge', 'bird-dog'], text: '大きな筋肉から、週2〜3回を目安に。体が強くなる感覚は自信にもつながります。', kb: ['rt-depression', 'rt-anxiety'] },
};

const COUNT = m => (m <= 5 ? 3 : m <= 10 ? 5 : 7);

export function buildMenu({ concerns = [], minutes = 10, afterBinge = false } = {}) {
  const picked = concerns.filter(c => PLAN[c]);
  if (!picked.length) return { items: [], effects: [], notes: ['悩みを1つ以上選んでね。'], sources: [] };
  const queues = picked.map(c => [...PLAN[c].ex]);
  const items = [];
  const limit = COUNT(minutes);
  while (items.length < limit && queues.some(q => q.length)) {
    for (const q of queues) {
      const id = q.shift();
      if (!id || items.some(i => i.id === id)) continue;
      const ex = BY_ID[id];
      if (afterBinge && ex.intensity !== 'gentle') continue;
      if (items.length < limit) items.push(ex);
    }
  }
  const effects = picked.map(c => ({ concern: CONCERNS.find(x => x.id === c).label, text: PLAN[c].text, kb: PLAN[c].kb }));
  const notes = [];
  if (afterBinge) notes.push('過食のあとは、体をいたわる軽い動きだけにしよう。食べた分を取り戻すための運動ではありません。次のご飯も、いつも通り食べてね。');
  notes.push('運動は「食べた分を消す」「帳消しにする」ためではなく、体と気分を楽にするためのもの。やらないと不安になるときは、休む日にしてOK。');
  notes.push('痛みが強くなる動きはやめてね。');
  const sources = [...new Set([...items.flatMap(i => i.kb), ...effects.flatMap(e => e.kb), 'compulsive-exercise'])];
  return { items, effects, notes, sources };
}
