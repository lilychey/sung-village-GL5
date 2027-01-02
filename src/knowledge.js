// 根拠データベース：フィードバックが引用してよい知識と、その出典
// evidence: 強い（複数の質の高い研究・メタ分析）／中程度／限定的（小規模・観察研究）／仮説（未検証）

export const EVIDENCE_ORDER = ['強い', '中程度', '限定的', '仮説'];

export const KNOWLEDGE = [
  {
    id: 'regular-eating', topic: 'CBT', evidence: '中程度',
    summary: '3食＋補食2〜3回を決まった時間に食べる「規則的な食事」は、過食へのCBT（CBT-E）の土台。守れた週ほど過食の回数が少ない。',
    sources: [
      { cite: 'Fairburn CG, Cooper Z, Shafran R (2003). Cognitive behaviour therapy for eating disorders: a "transdiagnostic" theory and treatment. Behaviour Research and Therapy 41(5):509-528' },
      { cite: 'Zendegui EA, West JA, et al. (2014). Binge eating frequency and regular eating adherence: the role of eating pattern in cognitive behavioral guided self-help. Eating Behaviors', url: 'https://doi.org/10.1016/j.eatbeh.2014.03.002' },
    ],
  },
  {
    id: 'cbt-treatment', topic: 'CBT', evidence: '強い',
    summary: '過食性障害には、CBTなどの心理療法に効果があることがメタ分析で示されている。専門家と取り組む価値がある。',
    sources: [{ cite: 'Hilbert A, et al. (2019). Meta-analysis of the efficacy of psychological and medical treatments for binge-eating disorder. Journal of Consulting and Clinical Psychology 87(1):91-105' }],
  },
  {
    id: 'restraint-binge', topic: 'CBT', evidence: '中程度',
    summary: '食事の制限やダイエットは、過食の引き金になりやすい（制限→反動の過食→さらに制限、の悪循環）。',
    sources: [
      { cite: 'Polivy J, Herman CP (1985). Dieting and binging: a causal analysis. American Psychologist 40(2):193-201' },
      { cite: 'Stice E (2002). Risk and maintenance factors for eating pathology: a meta-analytic review. Psychological Bulletin 128(5):825-848' },
    ],
  },
  {
    id: 'deprivation-craving', topic: 'CBT', evidence: '限定的',
    summary: '特定の食べ物を「禁止」していると、食べることに気をつけている人ほど、その食べ物を多く食べやすくなる。',
    sources: [{ cite: 'Polivy J, Coleman J, Herman CP (2005). The effect of deprivation on food cravings and eating behavior in restrained and unrestrained eaters. International Journal of Eating Disorders 38(4):301-309', url: 'https://pubmed.ncbi.nlm.nih.gov/16261600/' }],
  },
  {
    id: 'negative-affect', topic: 'CBT', evidence: '中程度',
    summary: '不安・寂しさ・イライラなどのつらい気持ちは、過食の直前に強まりやすい。過食はつらい気持ちを一時的にやわらげる役割をしていることがある。',
    sources: [{ cite: 'Haedt-Matt AA, Keel PK (2011). Revisiting the affect regulation model of binge eating: a meta-analysis of studies using ecological momentary assessment. Psychological Bulletin 137(4):660-681' }],
  },
  {
    id: 'glycemic', topic: '栄養', evidence: '限定的',
    summary: '血糖値が急に上がりやすい食事（甘いもの・精製された炭水化物だけ）のあとは、数時間後に空腹感や「もっと食べたい」気持ちが強まりやすい。たんぱく質・脂質・食物繊維と組み合わせるとゆるやかになる。',
    sources: [
      { cite: 'Ludwig DS, et al. (1999). High glycemic index foods, overeating, and obesity. Pediatrics 103(3):E26' },
      { cite: 'Lennerz BS, et al. (2013). Effects of dietary glycemic index on brain regions related to reward and craving in men. American Journal of Clinical Nutrition 98(3):641-647' },
    ],
  },
  {
    id: 'protein-satiety', topic: '栄養', evidence: '中程度',
    summary: 'たんぱく質は満腹感を長持ちさせやすい。毎食・補食に少しずつ入れるとよい。',
    sources: [{ cite: 'Leidy HJ, et al. (2015). The role of protein in weight loss and maintenance. American Journal of Clinical Nutrition 101(6):1320S-1329S' }],
  },
  {
    id: 'sleep', topic: '生活', evidence: '中程度',
    summary: '睡眠不足のあとは食欲を高めるホルモン（グレリン）が増え、満腹を伝えるホルモン（レプチン）が減り、特に炭水化物の多い食べ物が欲しくなりやすい（健康な若い男性での研究）。',
    sources: [{ cite: 'Spiegel K, Tasali E, Penev P, Van Cauter E (2004). Sleep curtailment in healthy young men is associated with decreased leptin levels, elevated ghrelin levels, and increased hunger and appetite. Annals of Internal Medicine 141(11):846-850' }],
  },
  {
    id: 'menstrual', topic: '生活', evidence: '限定的',
    summary: '月経前（黄体期）は、ホルモンの変化で過食や感情的な食べ方が起きやすいことが報告されている。意志の問題ではない。',
    sources: [
      { cite: 'Klump KL, Keel PK, Culbert KM, Edler C (2008). Ovarian hormones and binge eating: exploring associations in community samples. Psychological Medicine 38(12):1749-1757', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2885896' },
      { cite: 'Edler C, Lipson SF, Keel PK (2007). Ovarian hormones and binge eating in bulimia nervosa. Psychological Medicine 37(1):131-141' },
    ],
  },
  {
    id: 'iron-vitc', topic: '食べ合わせ', evidence: '強い',
    summary: '植物性の鉄（小松菜・ほうれん草・豆）は、ビタミンC（いちご・ブロッコリー・柑橘など）と一緒にとると吸収が高まる。',
    sources: [{ cite: 'Hallberg L, Brune M, Rossander L (1989). The role of vitamin C in iron absorption. International Journal for Vitamin and Nutrition Research Supplement 30:103-108' }],
  },
  {
    id: 'iron-tea', topic: '食べ合わせ', evidence: '強い',
    summary: '紅茶・コーヒー・緑茶のポリフェノールは、食事と一緒に飲むと植物性の鉄の吸収を大きく下げる。鉄をとりたい食事のときは、お茶やコーヒーを食事と時間をずらして飲むとよい（どのくらいずらせばよいかは、この研究では調べていない）。',
    sources: [{ cite: 'Hurrell RF, Reddy M, Cook JD (1999). Inhibition of non-haem iron absorption in man by polyphenolic-containing beverages. British Journal of Nutrition 81(4):289-295' }],
  },
  {
    id: 'iron-calcium', topic: '食べ合わせ', evidence: '中程度',
    summary: 'カルシウム（乳製品など）は、同じ食事の鉄の吸収を下げることがある。鉄の多い食事と乳製品は時間をずらすとよい。',
    sources: [{ cite: 'Hallberg L, et al. (1991). Calcium: effect of different amounts on nonheme- and heme-iron absorption in humans. American Journal of Clinical Nutrition 53(1):112-119' }],
  },
  {
    id: 'iron-fatigue', topic: '栄養', evidence: '中程度',
    summary: '月経のある女性では、貧血でなくても貯蔵鉄（フェリチン）が低いと疲れやすく、鉄の補給で疲労が減った研究がある。気になるときは血液検査でフェリチンを測ってもらうとよい。',
    sources: [{ cite: 'Vaucher P, et al. (2012). Effect of iron supplementation on fatigue in nonanemic menstruating women with low ferritin: a randomized controlled trial. CMAJ 184(11):1247-1254' }],
  },
  {
    id: 'chocolate-magnesium', topic: '分子栄養学', evidence: '仮説',
    summary: '「チョコが欲しいのはマグネシウム不足」という説はあるが、証明されてはいない。チョコへの欲求は、味・食感・ホルモンの変化など複数の要因が重なると考えられている。',
    sources: [{ cite: 'Bruinsma K, Taren DL (1999). Chocolate: food or drug? Journal of the American Dietetic Association 99(10):1249-1256', url: 'https://pubmed.ncbi.nlm.nih.gov/10524390/' }],
  },
  {
    id: 'orthomolecular', topic: '分子栄養学', evidence: '仮説',
    summary: '分子栄養学（オーソモレキュラー）は、栄養素の量を整えて心身の状態を良くしようとする考え方で、下の論文はその考え方を提唱したもの（効果を確かめた研究ではない）。食事で不足を補うことは大切だが、高用量のサプリで過食が良くなるかは確かめられていないので、サプリを増やすときは医師に相談する。',
    sources: [{ cite: 'Pauling L (1968). Orthomolecular psychiatry. Science 160(3825):265-271' }],
  },
  {
    id: 'mct', topic: '栄養', evidence: '限定的',
    summary: 'MCTオイル（中鎖脂肪酸）は満腹感をやや高める可能性があるが、効果は小さく研究も限られている。',
    sources: [{ cite: 'St-Onge MP, Jones PJ (2002). Physiological effects of medium-chain triglycerides: potential agents in the prevention of obesity. Journal of Nutrition 132(3):329-332' }],
  },
  {
    id: 'adhd-binge', topic: '特性', evidence: '中程度',
    summary: 'ADHDの特性（特に衝動性）は過食と結びつきやすい。過食のある人ではADHDの割合が高い。時間の感覚のずれで食事を抜きやすいことも関わるため、タイマーや「決まった時間に食べる」仕組みが役立つ。',
    sources: [
      { cite: 'Nazar BP, et al. (2016). The risk of eating disorders comorbid with attention-deficit/hyperactivity disorder: a systematic review and meta-analysis. International Journal of Eating Disorders 49(12):1045-1057', url: 'https://pubmed.ncbi.nlm.nih.gov/27859581/' },
      { cite: 'Kaisari P, Dourish CT, Higgs S (2017). Attention Deficit Hyperactivity Disorder (ADHD) and disordered eating behaviour: a systematic review and a framework for future research. Clinical Psychology Review 53:109-121', url: 'https://doi.org/10.1016/j.cpr.2017.03.002' },
    ],
  },
  {
    id: 'autism-interoception', topic: '特性', evidence: '限定的',
    summary: 'ASDの特性がある人は、空腹・満腹などの体の内側の感覚（内受容感覚）がつかみにくいことがあり、食行動の難しさと関係すると考えられている。「お腹が空いたか」より時計で食べる方が安定しやすい。予定の変化も負担になりやすい。',
    sources: [
      { cite: 'Adams KL, Mandy W, Catmur C, Bird G (2024). Potential mechanisms underlying the association between feeding and eating disorders and autism. Neuroscience & Biobehavioral Reviews 162:105717', url: 'https://doi.org/10.1016/j.neubiorev.2024.105717' },
      { cite: 'The relationship between interoception, alexithymia, autistic traits and eating pathology in autistic adults. Journal of Autism and Developmental Disorders (2025, online 2024)', url: 'https://link.springer.com/article/10.1007/s10803-024-06708-5' },
    ],
  },
  {
    id: 'ed-psychology', topic: '心理', evidence: '中程度',
    summary: '摂食障害を長引かせやすい心の特徴として、完璧主義、自己評価の低さ、つらい気持ちに耐えにくいこと、人間関係の悩みが挙げられる。CBT-Eでは、これらにも順に取り組む。',
    sources: [{ cite: 'Fairburn CG, Cooper Z, Shafran R (2003). Cognitive behaviour therapy for eating disorders: a "transdiagnostic" theory and treatment. Behaviour Research and Therapy 41(5):509-528' }],
  },
  {
    id: 'perfectionism', topic: '心理', evidence: '中程度',
    summary: '高すぎる基準を自分に課し、達成できないと自分を責める「臨床的な完璧主義」は、摂食障害のなりやすさや長引きやすさと関係する。完璧主義そのものに取り組むと、食行動の問題も減ることがある。',
    sources: [{ cite: 'Egan SJ, Wade TD, Shafran R (2011). Perfectionism as a transdiagnostic process: a clinical review. Clinical Psychology Review 31(2):203-212', url: 'https://doi.org/10.1016/j.cpr.2010.04.009' }],
  },
  {
    id: 'self-compassion', topic: '心理', evidence: '限定的',
    summary: '自分を責める代わりに、友だちにかけるような言葉を自分にかける「セルフ・コンパッション」の練習で、過食の日数が減った小規模な研究がある。やさしくされることが怖い人ほど、ゆっくり進めるとよい。',
    sources: [{ cite: 'Kelly AC, Carter JC (2015). Self-compassion training for binge eating disorder: a pilot randomized controlled trial. Psychology and Psychotherapy 88(3):285-303', url: 'https://doi.org/10.1111/papt.12044' }],
  },
  {
    id: 'alexithymia', topic: '心理', evidence: '中程度',
    summary: '摂食障害のある人は、自分の気持ちに気づいたり言葉にしたりするのが難しい（アレキシサイミア）傾向がある。「なんかそわそわ」を、選択肢から気持ちの名前を選ぶ練習が役立つ。',
    sources: [{ cite: 'Westwood H, Kerr-Gaffney J, Stahl D, Tchanturia K (2017). Alexithymia in eating disorders: systematic review and meta-analyses of studies using the Toronto Alexithymia Scale. Journal of Psychosomatic Research 99:66-81', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5986724' }],
  },
  {
    id: 'body-checking', topic: '心理', evidence: '中程度',
    summary: '体重を何度も量る、鏡やお腹を何度も確かめる「体型チェック」は、体型への不安をかえって強める。逆に、まったく見ないようにする「回避」も不安を保ちやすい。',
    sources: [{ cite: 'Shafran R, Fairburn CG, Robinson P, Lask B (2004). Body checking and its avoidance in eating disorders. International Journal of Eating Disorders 35(1):93-101' }],
  },
  {
    id: 'bloating-basics', topic: '体のしくみ', evidence: '中程度',
    summary: '「お腹が張る感じ（膨満感）」と「実際にお腹がふくらむこと（腹部膨張）」は別のもの。原因は、腸のガス、便秘、腸が刺激に敏感になっていること、早食いで空気を飲み込むこと、お腹の筋肉の反射などが重なる。多くは一時的で、脂肪が増えたわけではない。',
    sources: [
      { cite: 'Lacy BE, Cangemi D, Vazquez-Roque M (2021). Management of chronic abdominal distension and bloating. Clinical Gastroenterology and Hepatology 19(2):219-231' },
      { cite: 'Azpiroz F, Malagelada JR (2005). Abdominal bloating. Gastroenterology 129(3):1060-1078' },
    ],
  },
  {
    id: 'abdominophrenic', topic: '体のしくみ', evidence: '中程度',
    summary: '食後にお腹が目に見えてふくらむ人の一部では、横隔膜が下がり、お腹の壁がゆるむ「反射」が起きている。呼吸と姿勢（胸で浅く息をする、お腹を前に押し出す）を練習で整えると、ふくらみが減った小規模な研究がある。',
    sources: [
      { cite: 'Barba E, Accarino A, Azpiroz F, et al. Correction of abdominal distention by biofeedback-guided control of abdominothoracic muscular activity in a randomized, placebo-controlled trial. Clinical Gastroenterology and Hepatology', url: 'https://clinicaltrials.gov/study/NCT01205100' },
      { cite: 'Villoria A, Azpiroz F, et al. (2011). Abdomino-phrenic dyssynergia in patients with abdominal bloating and distension. American Journal of Gastroenterology 106(5):815-819' },
    ],
  },
  {
    id: 'after-binge-stomach', topic: '体のしくみ', evidence: '限定的',
    summary: '一度にたくさん食べると、胃が大きく伸びて苦しさや張りが出る。過食をくり返す人は胃がより大きく広がりやすいという研究もある。張りは消化が進むと数時間〜1日ほどで落ち着く。次の食事を抜くと、また過食につながりやすい。',
    sources: [{ cite: 'Geliebter A, Hashim SA (2001). Gastric capacity in normal, obese, and bulimic women. Physiology & Behavior 74(4-5):743-746' }],
  },
  {
    id: 'glycogen-water', topic: '体のしくみ', evidence: '中程度',
    summary: '炭水化物をたくさん食べた翌日に体重が増えるのは、主に水分。体はグリコーゲン（糖の貯金）1gにつき約3gの水を一緒に蓄える。脂肪が一晩で増えたわけではなく、数日で戻る。',
    sources: [
      { cite: 'Olsson KE, Saltin B (1970). Variation in total body water with muscle glycogen changes in man. Acta Physiologica Scandinavica 80(1):11-18' },
      { cite: 'Kreitzman SN, Coxon AY, Szaz KF (1992). Glycogen storage: illusions of easy weight loss, excessive weight regain, and distortions in estimates of body composition. American Journal of Clinical Nutrition 56(1 Suppl):292S-293S', url: 'https://pubmed.ncbi.nlm.nih.gov/1615908' },
    ],
  },
  {
    id: 'fodmap', topic: '体のしくみ', evidence: '中程度',
    summary: '小麦・玉ねぎ・豆・一部の果物などに多い「発酵しやすい糖（FODMAP）」は、腸で発酵してガスを出し、張りの原因になる。小麦で張る人は、グルテンより小麦のフルクタンが原因のことがある。ただし食べ物を減らす方法は過食の引き金になりやすいので、自己判断で制限せず、専門家と相談する。',
    sources: [
      { cite: 'Halmos EP, Power VA, Shepherd SJ, Gibson PR, Muir JG (2014). A diet low in FODMAPs reduces symptoms of irritable bowel syndrome. Gastroenterology 146(1):67-75' },
      { cite: 'Skodje GI, et al. (2018). Fructan, rather than gluten, induces symptoms in patients with self-reported non-celiac gluten sensitivity. Gastroenterology 154(3):529-539', url: 'https://pubmed.ncbi.nlm.nih.gov/29102613/' },
    ],
  },
  {
    id: 'ed-gut', topic: '体のしくみ', evidence: '中程度',
    summary: '摂食障害のある人には、張り・便秘・胃もたれなどのお腹の症状がとても多い。食事のリズムが整うと、症状が減っていくことが多い。',
    sources: [{ cite: 'Abraham S, Kellow JE (2013). Do the digestive tract symptoms in eating disorder patients represent functional gastrointestinal disorders? BMC Gastroenterology 13:38', url: 'https://doi.org/10.1186/1471-230X-13-38' }],
  },
  {
    id: 'menstrual-fluid', topic: '体のしくみ', evidence: '中程度',
    summary: '体の水分のたまりやすさ（むくみ・張り）は月経周期で変わり、生理が始まる日に最も強く、排卵のころにも強くなる。',
    sources: [{ cite: 'White CP, Hitchcock CL, Vigna YM, Prior JC (2011). Fluid retention over the menstrual cycle: 1-year data from the prospective ovulation cohort. Obstetrics and Gynecology International 2011:138451', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3154522' }],
  },
  {
    id: 'sodium-water', topic: '体のしくみ', evidence: '限定的',
    summary: '塩分をとると体に水がたまる、とよく言われるが、研究の結果は一致していない。塩分の量や体の状態によって、むくむこともあれば、ほとんど変わらないこともある。',
    sources: [{ cite: 'Heer M, Baisch F, Kropp J, Gerzer R, Drummer C (2000). High dietary sodium chloride consumption may not induce body fluid retention in humans. American Journal of Physiology Renal Physiology 278(4):F585-F595', url: 'https://pubmed.ncbi.nlm.nih.gov/10751219/' }],
  },
  {
    id: 'edema-basics', topic: '体のしくみ', evidence: '強い',
    summary: 'むくみは、血管から周りの組織に水分がしみ出してたまった状態。重力の影響を受けるので、立ち続けると足に、横になって寝ると顔やまぶたにたまりやすい。朝の顔のむくみは、起きて動くと引いていくことが多い。',
    sources: [{ cite: 'Hall JE, Hall ME. Guyton and Hall Textbook of Medical Physiology（第14版, 2020）体液とむくみの章' }],
  },
  {
    id: 'face-sleep', topic: '体のしくみ', evidence: '限定的',
    summary: '寝不足のあとは、まぶたが腫れぼったく見えると評価された研究がある（ただし、のちに顔を客観的に測った研究では差がはっきりしなかった）。',
    sources: [{ cite: 'Sundelin T, et al. (2013). Cues of fatigue: effects of sleep deprivation on facial appearance. Sleep 36(9):1355-1360', url: 'https://pubmed.ncbi.nlm.nih.gov/23997369/' }],
  },
  {
    id: 'leg-swelling', topic: '体のしくみ', evidence: '中程度',
    summary: '長く座る・立つ仕事のあとは、夕方に足がむくみやすい。ふくらはぎの筋肉は血液と水分を押し上げるポンプなので、歩く、足首を動かす、足を少し高くして休む、弱めの着圧ソックスをはくと防ぎやすい。',
    sources: [{ cite: 'Partsch H, Winiger J, Lun B (2004). Compression stockings reduce occupational leg swelling. Dermatologic Surgery 30(5):737-743', url: 'https://pubmed.ncbi.nlm.nih.gov/15099316/' }],
  },
  {
    id: 'body-red-flags', topic: '体のしくみ', evidence: '強い',
    summary: 'すぐ受診したほうがよいサイン：片足だけ急に腫れて痛い・赤い（血栓のことがある）、むくみと一緒に息苦しい、顔や唇が急に腫れて息がしづらい（救急：119）、張りが3週間以上続く、体重が理由なく減る、便に血が混じる、吐き続ける。',
    sources: [
      { cite: 'NHS. Oedema (swelling)', url: 'https://www.nhs.uk/conditions/oedema/' },
      { cite: 'NHS. Bloating', url: 'https://www.nhs.uk/conditions/bloating/' },
    ],
  },
  {
    id: 'rt-depression', topic: '運動', evidence: '中程度',
    summary: '筋トレ（レジスタンストレーニング）は、気分の落ち込みを中くらいの大きさで和らげる。どれだけ強くなったか・量が多いかとは関係がなく、続けることが大事。',
    sources: [{ cite: 'Gordon BR, et al. (2018). Association of efficacy of resistance exercise training with depressive symptoms. JAMA Psychiatry 75(6):566-576', url: 'https://pubmed.ncbi.nlm.nih.gov/29800984/' }],
  },
  {
    id: 'rt-anxiety', topic: '運動', evidence: '中程度',
    summary: '筋トレは不安を小〜中くらいの大きさで和らげる。やり方の細かい違いより、やることそのものに効果がある。',
    sources: [{ cite: 'Gordon BR, McDowell CP, Lyons M, Herring MP (2017). The effects of resistance exercise training on anxiety. Sports Medicine 47(12):2521-2532', url: 'https://pubmed.ncbi.nlm.nih.gov/28819746/' }],
  },
  {
    id: 'rt-sleep', topic: '運動', evidence: '中程度',
    summary: '筋トレを続けると、とくに「よく眠れた感じ」が良くなる。1回だけの効果ははっきりしない。',
    sources: [{ cite: 'Kovacevic A, Mavros Y, Heisz JJ, Fiatarone Singh MA (2018). The effect of resistance exercise on sleep: a systematic review of randomized controlled trials. Sleep Medicine Reviews 39:52-68' }],
  },
  {
    id: 'activity-gas', topic: '運動', evidence: '限定的',
    summary: '軽く体を動かすと、腸のガスが出やすくなり、お腹の張りが和らぐ（張りに悩む人の小さな研究）。食後にゆっくり歩くのが手軽。',
    sources: [{ cite: 'Villoria A, Serra J, Azpiroz F, Malagelada JR (2006). Physical activity and intestinal gas clearance in patients with bloating. American Journal of Gastroenterology 101(11):2552-2557', url: 'https://pubmed.ncbi.nlm.nih.gov/17029608/' }],
  },
  {
    id: 'neck-strength', topic: '運動', evidence: '中程度',
    summary: '首・肩まわりの筋トレ（ダンベルやペットボトルでの肩すくめ・腕上げなど）を続けると、首・肩のこりや痛みが減る。',
    sources: [
      { cite: 'Andersen LL, et al. (2008). Effect of two contrasting types of physical exercise on chronic neck muscle pain. Arthritis & Rheumatism 59(1):84-91', url: 'https://pubmed.ncbi.nlm.nih.gov/18163419/' },
      { cite: 'Andersen LL, et al. (2008). A randomized controlled intervention trial to relieve and prevent neck/shoulder pain. Medicine & Science in Sports & Exercise 40(6):983-990', url: 'https://pubmed.ncbi.nlm.nih.gov/18461010/' },
    ],
  },
  {
    id: 'back-exercise', topic: '運動', evidence: '中程度',
    summary: '長く続く腰の痛みには、運動が痛みを和らげる（何もしないよりは良い）。種類による差は大きくない。',
    sources: [{ cite: 'Hayden JA, et al. (2021). Exercise therapy for chronic low back pain. Cochrane Database of Systematic Reviews CD009790', url: 'https://pubmed.ncbi.nlm.nih.gov/34580864/' }],
  },
  {
    id: 'exercise-pms', topic: '運動', evidence: '限定的',
    summary: '運動は生理前の不調（PMS）を和らげる可能性がある。ただし研究の質はまだ高くない。',
    sources: [{ cite: 'Pearce E, et al. (2020). Exercise for premenstrual syndrome: a systematic review and meta-analysis of randomised controlled trials. BJGP Open 4(3)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7465566' }],
  },
  {
    id: 'compulsive-exercise', topic: '運動', evidence: '中程度',
    summary: '摂食障害では、食べた分を「消すため」の運動や、やらないと強い不安になる運動（強迫的な運動）がよく見られ、回復を遅らせる。運動は罰や帳消しではなく、体と気分を楽にするために行う。',
    sources: [{ cite: 'Dittmer N, Jacobi C, Voderholzer U (2018). Compulsive exercise in eating disorders: proposal for a definition and a clinical assessment. Journal of Eating Disorders 6:42', url: 'https://link.springer.com/article/10.1186/s40337-018-0219-x' }],
  },
  {
    id: 'dri', topic: '栄養', evidence: '強い',
    summary: '栄養素の目安量は、厚生労働省「日本人の食事摂取基準」を参考にしている。',
    sources: [{ cite: '厚生労働省「日本人の食事摂取基準（2025年版）」', url: 'https://www.mhlw.go.jp/stf/newpage_44138.html' }],
  },
];

const BY_ID = new Map(KNOWLEDGE.map(k => [k.id, k]));

export function knowledgeById(id) {
  return BY_ID.get(id) ?? null;
}

export function sourceUrl(src) {
  if (src.url && src.url.startsWith('https://')) return src.url;
  return 'https://pubmed.ncbi.nlm.nih.gov/?term=' + encodeURIComponent(src.cite.replace(/\s*\(.*$/, '') + ' ' + (src.cite.match(/\)\.\s*([^.]+)/)?.[1] ?? ''));
}

export function knowledgeForPrompt() {
  return KNOWLEDGE.map(k => `- [${k.id}]（根拠：${k.evidence}）${k.summary}`).join('\n');
}

// わからないことの質問から、関係する根拠を探す（AIなしでも使える）
const STOP = new Set([...'のはがをにでともかなるたてですまいうよねへやだしれこそあどんっ？?！!、。 　'].concat(['なぜ', 'なんで', 'どうし', 'うして', 'ですか', 'ますか']));
const ALIAS = [[/むくみ|むくむ|浮腫/, 'むくみ'], [/張る|張り|ぽんぽこ|膨満|ガス/, 'お腹の張り'], [/紅茶|コーヒー|緑茶|お茶/, '紅茶・コーヒー・緑茶'], [/筋トレ|筋肉|運動/, '筋トレ'], [/体重/, '体重'], [/生理|月経|PMS/, '生理'], [/眠|睡眠|寝不足/, '睡眠'], [/イライラ|不安|そわそわ/, '不安'], [/落ち込|憂うつ|気分/, '気分の落ち込み'], [/ADHD/, 'ADHD'], [/ASD|自閉/, '自閉'], [/甘い|チョコ/, 'チョコレート'], [/血糖/, '血糖']];
function grams(text) {
  const t = String(text ?? '').normalize('NFKC').replace(/[のはがをにでともへや、。，．・（）()「」\s？?！!]/g, '');
  const out = new Set();
  for (let i = 0; i < t.length - 1; i++) {
    const g = t.slice(i, i + 2);
    if (STOP.has(g) || [...g].every(c => STOP.has(c))) continue;
    out.add(g);
  }
  return out;
}
const INDEX = KNOWLEDGE.map(k => ({ k, g: grams(k.topic + ' ' + k.summary) }));
export function searchKnowledge(query, limit = 3) {
  const q = String(query ?? '');
  const expanded = q + ' ' + ALIAS.filter(([re]) => re.test(q)).map(([, w]) => w).join(' ');
  const qg = grams(expanded);
  if (!qg.size) return [];
  const scored = INDEX.map(({ k, g }) => {
    let s = 0;
    for (const x of qg) if (g.has(x)) s += /[\u4e00-\u9fff\u30a0-\u30ffA-Za-z]/.test(x) ? 2 : 1;
    return { k, s };
  }).filter(x => x.s >= 3).sort((a, b) => b.s - a.s);
  if (!scored.length) return [];
  return scored.filter(x => x.s >= scored[0].s * 0.5).slice(0, limit).map(x => x.k);
}
