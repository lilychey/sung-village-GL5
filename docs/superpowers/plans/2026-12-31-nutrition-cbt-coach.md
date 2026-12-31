# 栄養指導＋CBTコーチアプリ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** そわそわの最中に開ける、食事記録・栄養の過不足表示・CBT（そわそわSOS）を備えた個人用アプリを、Claude artifact と独立 PWA の両方で動く形で作る。

**Architecture:** ビルド不要のプレーン ES modules。純粋なロジック（栄養集計、空腹判定、安全判定、プロンプト組み立て、結果の検証、週の集計）は `src/` の小さなモジュールにして `node --test` で検証する。AI と保存先はアダプタ（`src/ai/`, `src/store/`）で差し替え、`src/env.js` が実行環境を判定して選ぶ。コーチの方針は `coach.md` に置き、実行時に fetch してシステムプロンプトにする。

**Tech Stack:** HTML / CSS / JavaScript (ES2022 modules)、Node 20+ の `node:test`（テストのみ、依存なし）、Playwright（画面確認のみ、プリインストール済み）。

**Spec:** `docs/superpowers/specs/2026-12-31-nutrition-cbt-coach-design.md`

## Global Constraints

- UI はすべて日本語。スマホ縦画面（360px幅）で横スクロールが出ない。
- ビルド手順・npm 依存なし。`index.html` をそのまま開いて動く（独立版はローカルサーバー経由）。
- 体重の入力・表示は一切作らない。
- カロリー数値と「摂りすぎ」表示は設定 `showCalories`（初期値 `false`）が `true` のときだけ。過剰を赤で警告しない。
- 食べたことを「失敗」「ダメ」と表現する文言を UI に置かない。
- コーチ名はオリジナル（「ミナ」）。実在の指導士の名前は出さない。
- 写真は保存しない（AI に送るだけ）。保存するのはテキストと推定栄養素のみ。
- AI・保存先から来た値は必ず `textContent` で表示（innerHTML に入れない）。
- APIキーは独立版の `localStorage` のみ。書き出し JSON に含めない。
- 「これは治療の代わりではありません」の一文を設定画面と SOS 画面に常に表示。
- artifact 内では service worker を登録しない（フレームが拒否する）。

## Review Focus

1. **AI が壊れた JSON や数値でない値を返す** → 食事は保存され、栄養は「推定できませんでした」と表示、フィードバックは文章だけ出す（`parseMealResult` テスト）。
2. **今日の記録がゼロ・早朝に開く** → 全項目「足りてない」で責める見た目にならない（時刻比例の目安、`dayFraction` 下限 0.2 のテスト）。
3. **AI が使えない（未設定・同意拒否・レート制限・オフライン）** → 記録と SOS は AI なしで最後まで進める（SOS の固定フロー、`createAI` が `null` を返すテスト）。
4. **SOS で危険な言葉が入力される** → AI の返事を待たずに相談先を表示（`detectRisk` テスト）。
5. **書き出した JSON を別環境で読み込む／同じファイルを2回読み込む** → 重複せず、APIキーは含まれない（`importAll` の id 重複除外テスト）。

---

## File Structure

```
index.html              画面の骨組み、タブ（ホーム/記録/SOS/ふりかえり/設定）
app.css                 見た目
coach.md                コーチの方針（他のAIに貼れる単体の文章）
manifest.webmanifest    PWA
sw.js                   独立版のオフラインキャッシュ
src/env.js              実行環境の判定
src/nutrition.js        目安量・集計・判定・ローカルの提案
src/timing.js           最後の食事からの時間・空腹判定
src/safety.js           危険語の判定・相談先
src/distortions.js      考えのくせの一覧
src/prompts.js          AI へのプロンプト組み立てと返答の検証
src/review.js           週のふりかえり集計
src/ai/index.js         createAI(settings, env)
src/ai/artifact.js      Claude artifact の sample
src/ai/http.js          Anthropic / OpenAI互換 / Gemini の fetch
src/store/index.js      createStore(env)
src/store/local.js      localStorage 版（テスト用にメモリ版も）
src/store/artifactdb.js artifact db 版
src/ui/app.js           起動・タブ切り替え
src/ui/home.js  src/ui/meal.js  src/ui/sos.js  src/ui/review.js  src/ui/settings.js
tests/*.test.js
README.md
```

---

### Task 1: 栄養の目安・集計・判定

**Files:** Create `src/nutrition.js`, `tests/nutrition.test.js`, `package.json`（`{"type":"module","scripts":{"test":"node --test tests/"}}` のみ）

**Interfaces — Produces:**
- `NUTRIENTS: Array<{key, label, unit, target}>`（下表の順）
- `type Nutrients = Partial<Record<key, number>>`
- `sumNutrients(meals: Array<{nutrients?: Nutrients}>): Nutrients`
- `dayFraction(date: Date): number` = clamp((時 + 分/60 − 7) / 15, 0.2, 1)
- `statusFor(value: number, target: number, fraction: number): 'ok'|'some'|'low'` — ratio = value/(target×fraction)。≥0.9 `ok`、≥0.6 `some`、それ未満 `low`
- `STATUS_LABEL = {ok:'OK', some:'あと少し', low:'足りてない'}`
- `localSuggestion(statuses: Record<key,status>): string` — `low` のうち表の上から最初の項目に対応する固定文。全部 ok なら「いい感じです。次も主食＋たんぱく質で。」

目安量（成人女性・日本人の食事摂取基準を参考）:

| key | label | unit | target | localSuggestion |
|---|---|---|---|---|
| carbs | 炭水化物 | g | 260 | おにぎり1個（ご飯150g）を足そう |
| protein | たんぱく質 | g | 60 | ゆで卵・納豆・鮭などを1品 |
| fat | 脂質 | g | 55 | MCTオイル小さじ1やナッツ少し |
| fiber | 食物繊維 | g | 18 | かぼちゃ・きのこ・海藻を1品 |
| iron | 鉄 | mg | 10.5 | 赤身の魚・あさり・小松菜 |
| zinc | 亜鉛 | mg | 8 | 牛赤身・卵・納豆 |
| calcium | カルシウム | mg | 650 | ヨーグルト・小魚・豆腐 |
| magnesium | マグネシウム | mg | 270 | 納豆・ほうれん草・玄米 |
| vitB1 | ビタミンB1 | mg | 1.1 | 豚肉・玄米 |
| vitC | ビタミンC | mg | 100 | いちご・キウイ・ブロッコリー |
| vitD | ビタミンD | µg | 8.5 | 鮭・いわし缶・きのこ |
| kcal | エネルギー | kcal | 2000 | （表示は showCalories 時のみ。提案対象外） |

- [ ] **Step 1: テストを書く** — `sumNutrients` が欠けたキー・`nutrients` なしの食事を 0 扱いで合計する／`dayFraction(new Date(2026,0,1,6,0))===0.2`、`(…,14,30)===0.5`、`(…,23,0)===1`／`statusFor(54,60,1)==='ok'`、`statusFor(36,60,1)==='some'`、`statusFor(10,60,1)==='low'`、`statusFor(12,60,0.2)==='ok'`（早朝に責めない）／`localSuggestion({carbs:'ok',protein:'low',iron:'low'})` がたんぱく質の文を返す。
- [ ] **Step 2:** `npm test` → FAIL（モジュールなし）
- [ ] **Step 3:** 実装
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** commit `add nutrition targets and status`

### Task 2: 空腹判定・安全判定・考えのくせ

**Files:** Create `src/timing.js`, `src/safety.js`, `src/distortions.js`, `tests/timing.test.js`, `tests/safety.test.js`

**Interfaces — Produces:**
- `hoursSince(iso: string|null, now: Date): number|null`
- `hungerCheck({hours: number|null, hadStaple: boolean}): {likelyHungry: boolean, message: string}` — `hours===null` または `hours>=3.5` または（`!hadStaple && hours>=2.5`）で `likelyHungry:true`、message「それは過食じゃなくて、体がエネルギーを欲しがっているサインかも。まずおにぎり1個（ご飯ものを）食べよう。」。それ以外は「体はある程度満たされていそう。少しだけ、頭の中の声を一緒に見てみよう。」
- `detectRisk(text: string): 'crisis'|'distress'|null` — crisis 語: 死にたい, 消えたい, 自殺, 生きていたくない, 吐く, 吐いた, 下剤。distress 語: 最悪, 自分が嫌, 価値がない, もう無理, 全部ダメ。全角半角・空白を無視して部分一致。crisis 優先。
- `RESOURCES: Array<{name, tel, note}>`:
  - こころの健康相談統一ダイヤル / 0570-064-556 / お住まいの地域の窓口につながります
  - よりそいホットライン / 0120-279-338 / 24時間・無料
  - いのちの電話（ナビダイヤル） / 0570-783-556 / 10時〜22時
  - 緊急のとき / 119 / 命の危険があるとき
  - 摂食障害の専門相談 / （番号なし）/ 「摂食障害全国支援センター」で検索、または心療内科・精神科へ
- `DISTORTIONS: Array<{id, name, example, question}>` — `allOrNothing` 0か100か／「もう今日は全部ダメ」／「少し多く食べた＝一日が台無し、は本当？」、`fortune` 先読みの不安／「絶対太る」「カロリーオーバーする」／「それは今わかっていること？予想？」、`should` べき思考／「〜しなきゃ」「食べちゃダメ」／「友だちにも同じルールを言う？」、`discount` できたことを小さく見る／「まだまだ」／「今日できたことを1つ挙げるなら？」、`label` レッテル貼り／「意志が弱い」「私はダメ」／「出来事と自分の価値を分けると？」、`emotional` 気持ち＝事実／「不安だから食べすぎてるはず」／「感じていることと、実際の量は同じ？」

- [ ] **Step 1: テストを書く** — `hungerCheck({hours:4,hadStaple:true}).likelyHungry===true`、`({hours:2,hadStaple:true})===false`、`({hours:2.6,hadStaple:false})===true`、`({hours:null,…})===true`／`detectRisk('もう死にたい')==='crisis'`、`detectRisk('自分が 嫌')==='distress'`、`detectRisk('おなかすいた')===null`、`detectRisk('最悪、消えたい')==='crisis'`／`DISTORTIONS.length===6` かつ全要素に4フィールド。
- [ ] **Step 2:** FAIL 確認 → **Step 3:** 実装 → **Step 4:** PASS → **Step 5:** commit `add hunger check, safety, distortions`

### Task 3: coach.md とプロンプト・返答の検証

**Files:** Create `coach.md`, `src/prompts.js`, `tests/prompts.test.js`

`coach.md` は単体で他のAIに貼って使える文章。含める節: 役割（コーチ「ミナ」、過食に悩む人の栄養と気持ちの伴走者、治療の代わりではない）／栄養の方針（胃腸→血糖の安定、食間3〜4時間以内、毎食主食、こまめな補食、炭水化物＋たんぱく質、MCTオイル・寝る前の果物は選択肢）／話し方（短く温かい、まずできたことを褒める、責めない、「失敗」「ダメ」を使わない、カロリー・体重の話をこちらから出さない）／CBT の進め方（状況→考え→気持ち→考えのくせ→別の見方→小さな行動。答えを押しつけず質問で）／考えのくせ6種（Task 2 と同じ）／安全（自傷・希死念慮・嘔吐・下剤の話が出たら相談先を案内、つらさが続くなら専門医をすすめる）／アプリ連携時の出力形式（下記 JSON）。

**Interfaces — Consumes:** `NUTRIENTS`（Task 1）, `DISTORTIONS`（Task 2）
**Produces:**
- `buildMealMessages({coach: string, meal: {time, text}, today: Nutrients, showCalories: boolean}): {system: string, messages: Array<{role,content}>}` — 返答を次の JSON のみにするよう指示: `{"nutrients":{<NUTRIENTSのkey>: number}, "feedback": string, "suggestion": string}`。`showCalories:false` なら feedback でカロリーに触れないよう指示。
- `parseMealResult(text: string): {nutrients: Nutrients|null, feedback: string, suggestion: string}` — 前後の文やコードフェンスがあっても最初の `{…}` を取り出す。数値でない・負・NaN の栄養値は捨てる。未知キーは捨てる。JSON が取れなければ `nutrients:null`、`feedback` は元テキスト（空なら「記録しました。」）、`suggestion:''`。
- `buildSosMessages({coach, history: Array<{role,content}>, context: {hours, distortionIds: string[]}}): {system, messages}` — 1〜3文で返し、最後は質問1つで終える指示。

- [ ] **Step 1: テストを書く** — `parseMealResult('はい\n```json\n{"nutrients":{"protein":20,"iron":"x","foo":1,"carbs":-3},"feedback":"いいね","suggestion":"卵"}\n```')` → `nutrients` は `{protein:20}` のみ／`parseMealResult('ごめんなさい')` → `{nutrients:null, feedback:'ごめんなさい', suggestion:''}`／`buildMealMessages({…showCalories:false}).system` に `coach` 本文と「カロリー」に触れない指示を含む／`buildSosMessages` の `messages` が `history` で終わり最後が `user`。
- [ ] **Step 2–5:** FAIL → 実装 → PASS → commit `add coach guide and prompts`

### Task 4: 保存（ストア）

**Files:** Create `src/store/index.js`, `src/store/local.js`, `src/store/artifactdb.js`, `tests/store.test.js`

**Produces（両アダプタ共通）:**
- `Meal = {id, time: ISO, text, mood: 0-10|null, thought: string, nutrients: Nutrients|null, feedback, suggestion}`
- `Sos = {id, time: ISO, hours: number|null, likelyHungry: boolean, situation, thought, feeling, distortionIds: string[], reframe, action, after: string, ateAnyway: boolean|null}`
- `Settings = {showCalories: false, provider: 'auto'|'anthropic'|'openai'|'gemini', model: string, baseUrl: string}`（APIキーは `localStorage['coach.apiKey']` に別保存、ストア経由にしない）
- store API: `addMeal(m)`, `updateMeal(m)`, `listMeals(sinceISO)`, `addSos(s)`, `listSos(sinceISO)`, `getSettings()`, `saveSettings(s)`, `exportAll(): {version:1, meals, sos, settings}`, `importAll(data): {added: number}` — id が既存なら飛ばす。すべて Promise。
- `createLocalStore(storage = localStorage)` — キー `coach.meals`, `coach.sos`, `coach.settings`。storage が throw しても動く（メモリに退避）。
- `createArtifactStore(db, userId)` — `data/users/<id>/meals/<mealId>`, `data/users/<id>/sos/<sosId>`, `data/users/<id>/prefs/settings`。1件1ドキュメント。
- `createStore(env)` — `env.db && env.userId` があれば artifact 版、なければ local 版。
- `newId(): string`（時刻＋乱数）

- [ ] **Step 1: テストを書く**（メモリの storage を渡した local 版で）— 追加→`listMeals(昨日)` に出る、`sinceISO` より前は出ない／`exportAll` に apiKey 文字列が含まれない／同じ export を `importAll` 2回 → 2回目 `added===0`／`getSettings()` 初期値 `showCalories===false`／getItem が throw する storage でも `addMeal` が成功。
- [ ] **Step 2–5:** FAIL → 実装 → PASS → commit `add storage adapters`

### Task 5: AI アダプタと環境判定

**Files:** Create `src/env.js`, `src/ai/index.js`, `src/ai/artifact.js`, `src/ai/http.js`, `tests/ai.test.js`

**Produces:**
- `detectEnv(): Promise<{inArtifact: boolean, sample: fn|null, db: obj|null, userId: string|null}>` — `window.claude?.use` があれば `use('sample')`, `use('db')`, `use('user')` を 10 秒タイムアウトで待つ。なければ全部 null。
- 共通 AI インターフェース `{name, complete({system, messages, images?: Blob[]}): Promise<string>}`
- `artifactAI(sample)` — `sample([{role:'user',content: system + '\n\n' + 最後までの会話}], {images, modelTier:'default'})` の `.text`。（sample は system を持たないので先頭に結合）
- `httpAI({provider, apiKey, model, baseUrl, fetch})`:
  - anthropic: `POST https://api.anthropic.com/v1/messages`、ヘッダ `x-api-key`, `anthropic-version: 2023-06-01`, `anthropic-dangerous-direct-browser-access: true`、既定 model `claude-sonnet-5-5`、画像は base64 image block。
  - openai: `POST {baseUrl||'https://api.openai.com/v1'}/chat/completions`、`Authorization: Bearer`、既定 model `gpt-4o-mini`、画像は `image_url` の data URL。
  - gemini: `POST https://generativelanguage.googleapis.com/v1beta/models/{model||'gemini-2.0-flash'}:generateContent?key=…`、`systemInstruction`、画像は `inline_data`。
  - 非 2xx は `Error('AI_HTTP_' + status)`。
- `createAI(settings, env, apiKey): AI|null` — provider `auto` かつ `env.sample` → artifact 版。provider が http 系かつ apiKey あり → http 版。それ以外 `null`。
- `resizeImage(file: File, maxSide=1024): Promise<Blob>`（JPEG、canvas）— 画面側で使う。テスト対象外。

- [ ] **Step 1: テストを書く**（`fetch` をモックで渡す）— anthropic 版が正しい URL・3ヘッダ・`system` を送り、`content[0].text` を返す／openai 版が `choices[0].message.content` を返す／gemini 版が `candidates[0].content.parts[0].text` を返す／500 で `AI_HTTP_500` を throw／`createAI({provider:'auto'},{sample:null},'')===null`、`createAI({provider:'openai'},{},'k').name==='openai'`。
- [ ] **Step 2–5:** FAIL → 実装 → PASS → commit `add AI adapters`

### Task 6: 週のふりかえり集計

**Files:** Create `src/review.js`, `tests/review.test.js`

**Produces:** `weeklySummary(meals: Meal[], sos: Sos[], now: Date): {sosCount, hungryCount, topDistortions: Array<{id,count}>(上位3), longGaps: number /* 食間4時間超の回数、22時〜7時の間は数えない */, wins: string[]}` — wins は事実だけから作る: 「食間4時間以内で過ごせた日が◯日」「SOSを開いて立ち止まれた回数◯回」「記録した日が◯日」（0 の項目は出さない）。

- [ ] **Step 1: テストを書く** — 9:00, 12:00, 18:00 の3食 → `longGaps===1`（12→18）／前日 21:00 と当日 8:00 → 夜間なので 0／distortionIds の集計順／記録0件 → `wins` 空配列で例外なし。
- [ ] **Step 2–5:** FAIL → 実装 → PASS → commit `add weekly review`

### Task 7: 画面（ホーム・記録・SOS・ふりかえり・設定）

**Files:** Create `index.html`, `app.css`, `src/ui/app.js`, `src/ui/home.js`, `src/ui/meal.js`, `src/ui/sos.js`, `src/ui/review.js`, `src/ui/settings.js`

**Consumes:** Task 1〜6 の全 Produces。各 `src/ui/*.js` は `render(root: HTMLElement, ctx: {store, ai, env, settings, go(tab)})` を export。

画面の決まり:
- 下部タブ5つ（ホーム／記録／SOS／ふりかえり／設定）。hash `#home` `#meal` `#sos` `#review` `#settings` でルーティング。
- **ホーム:** 最上部に画面幅いっぱいの「そわそわしてる」ボタン（高さ 96px 以上）→ `#sos`。その下に「最後に食べてから◯時間◯分」（3.5時間以上で「補食のタイミングです」）、今日の栄養バー（`STATUS_LABEL`、`kcal` は showCalories 時のみ数値）、次のおすすめ（最新食事の `suggestion`、なければ `localSuggestion`）。
- **記録:** 写真（`<input type=file accept=image/* capture=environment>`）、時刻（初期値は今）、内容メモ、そわそわ度スライダー 0〜10、気持ち・考え（任意）。保存 → まずストアに保存 → AI があれば `buildMealMessages`→`complete`→`parseMealResult`→`updateMeal`。待機中は「ミナが見ています…」。AI なし／エラー時は「記録しました。（AIにつながっていないので、栄養の推定はお休み）」。
- **SOS:** ステップ式。①最後の食事時刻（ストアから自動表示）＋「最後の食事にご飯もの（主食）はあった？」はい／いいえ → `hungerCheck`。空腹なら message と「食べた」「もう少し話す」ボタン。②状況・頭の中の声・気持ち（各テキスト）。③考えのくせを `DISTORTIONS` からカードで複数選択（例と質問を表示）。④別の見方：AI があれば `buildSosMessages` で1往復ずつ会話、なければ選んだくせの `question` を順に表示して書き込み欄。⑤その場でできること（4-7-8呼吸のガイド付きタイマー、場所を変える、15分待つタイマー）。⑥振り返り「今の気持ちは？」と「食べた／食べていない／まだわからない」→ `addSos`。どの答えでも「立ち止まれたこと自体が前進です」と表示。
- 全テキスト入力に `detectRisk` を入力時に適用。`crisis` → 画面上部に `RESOURCES` を固定表示（電話番号は文字でも表示）。`distress` → 「つらさが続くときは、専門の人に話してみるのも大事な選択肢です」と相談先へのリンク。
- **ふりかえり:** `weeklySummary` を表示（wins を最初に、次に起きやすい場面と考えのくせ上位）。
- **設定:** showCalories トグル、AI 接続（自動（Claude内）／Anthropic／OpenAI互換／Gemini、モデル名、Base URL、APIキー入力 `type=password`）、書き出し（JSON をテキストエリアに出して「コピー」ボタン。独立版ではダウンロードも）、読み込み（ファイル選択または貼り付け）、相談先一覧、「これは治療の代わりではありません」。
- 見た目: 落ち着いた明るい色（ご飯・かぼちゃを思わせる温かい黄みのアクセント）、ボタン 44px 以上、入力 16px、`prefers-reduced-motion` でアニメなし、ダーク対応。
- `index.html` に `<meta name="claude:search">`、`viewport`、manifest リンク。artifact でないときだけ `sw.js` を登録。

- [ ] **Step 1:** 実装（`python3 -m http.server` で配信）
- [ ] **Step 2: Playwright で確認** — 360×740 で各タブを開き、横スクロールなし（`document.documentElement.scrollWidth <= 360`）、コンソールエラー 0、SOS で「死にたい」と入力すると相談先が出る、記録を保存するとホームの「最後に食べてから」が 0時間台になる。スクショを scratchpad に保存して目視。
- [ ] **Step 3:** commit `add app screens`

### Task 8: PWA・README・artifact 公開

**Files:** Create `manifest.webmanifest`, `sw.js`, `README.md`

- `sw.js`: アプリのファイル一覧を cache-first。AI API への通信はキャッシュしない。
- `README.md`（日本語）: できること／Claudeの中で使う方法／独立アプリとして使う方法（GitHub Pages などに置く、ホーム画面に追加、APIキーの入れ方と料金の注意）／他のAIで使う方法（`coach.md` を貼る、コードを渡すときの構成説明）／記録の移し方／安全について。

- [ ] **Step 1:** 作成し `npm test` が全 PASS のまま
- [ ] **Step 2:** `publish_files` で artifact 公開（title「ととのえノート」、icon `leaf`）、`declare_capabilities` で `{sample:{images:true}, db:{}, user:{}, ui:{…必要なら}}` を宣言。db の rules は既定（`data/users/<id>/` は本人のみ）。
- [ ] **Step 3:** `db_list` で書き込み先コレクションを確認
- [ ] **Step 4:** commit `add PWA files and README`、push

---

## 追加（設計書 §7 への対応）— Task 3b を Task 5 の前に行う

### Task 3b: 根拠データベース・過食の読み取り・特性

**Files:** Create `src/knowledge.js`, `src/craving.js`, `tests/knowledge.test.js`; Modify `src/prompts.js`, `coach.md`, `src/store/common.js`

**Produces:**
- `KNOWLEDGE: Array<{id, topic, summary, evidence: '強い'|'中程度'|'限定的'|'仮説', sources: Array<{cite, url}>}>`、`EVIDENCE_ORDER`、`knowledgeById(id)`、`sourceUrl(src)`（url がなければ PubMed 検索 URL）
- `CRAVING_TYPES`, `FEELINGS`, `TRIGGERS`（id と label の配列）
- `cravingInsights({cravings, triggers, feeling, hours, statuses, traits}): Array<{text, kb: string[]}>`
- `buildMealMessages` に `traits`, `insights`, `knowledge` を追加、返答 JSON に `"sources": [id]`。`parseMealResult` は KNOWLEDGE にない id を捨てる。
- `buildSosMessages` に `traits` を追加。
- `DEFAULT_SETTINGS.traits = {adhd:false, asd:false}`
- `Meal` に `isBinge, cravings[], feeling[], feelingText, triggers[], sources[]`

テスト: 全 KNOWLEDGE 項目に出典1件以上・evidence が4種のどれか・id が coach.md に出てくる／`cravingInsights({cravings:['sweet'], hours:4, statuses:{carbs:'low'}})` がエネルギー不足の候補（kb に regular-eating）を含む／`triggers:['premenstrual']` で menstrual を含む／`traits:{asd:true}` で autism-interoception を含む／`parseMealResult` が未知の source id を捨てる。

---

## 第2版（設計書 §8）

- **P2-1 チャットの保存**: store に `addChat(msg)`, `listChats(sinceISO)`（`ChatMsg = {id, time, role:'user'|'assistant', text, mealId?, sources?, kind?}`）。artifact は `data/users/<id>/lists/chat/<msgId>`。テスト: 追加と期間での一覧、import/export に含まれ重複しない。
- **P2-2 チャットのプロンプトと解析**: `buildChatMessages({coach, history, today, hours, statuses, traits, showCalories, now})`、`parseChatResult(text) -> {reply, meal: MealDraft|null, sources}`。meal は `{time, text, nutrients, isBinge, cravings, feeling, feelingText, triggers, body}` で、各 id は既知のものだけ残す。時刻は ISO として読めなければ現在時刻。テスト: 正しい JSON、未知 id の除外、JSON なし→ reply のみ、途中切れ→生 JSON を見せない。
- **P2-3 バーコード**: `src/barcode.js` に `validBarcode(code)`（EAN-13/EAN-8/UPC-A のチェックディジット）、`parseOffProduct(json) -> {name, brand, per100g: Nutrients, serving}|null`、`lookupProduct(code, {fetch, sample})`。テスト: 4901234567894 は有効・末尾違いは無効、OFF の応答から kcal・たんぱく質・脂質・炭水化物・食塩相当量を取り出す、status 0 は null。
- **P2-4 入力デバイス**: `src/ui/devices.js` に `createVoice(env)`, `openCamera(container) -> Promise<Blob|null>`, `scanBarcode(container | Blob) -> Promise<string|null>`。手動確認。
- **P2-5 チャット画面**: `src/ui/chat.js` を「記録」タブにし、旧フォームは `#form`。送信→保存→AI→返事と記録カード。AI なしでもメッセージは記録され、体の感じ・過食のローカル読み取りを返す。危険語はバナー。Playwright（偽 AI）で確認。
- **P2-6 公開**: capabilities に `camera`, `dictation`, `sample.webSearch` を追加。
