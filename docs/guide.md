# 使い方の詳細

インストールと基本の使い方は、[`@design-css/react`](../packages/react/README.md) と [`@design-css/hono`](../packages/hono/README.md) の README にある。`design.css` の書き方は [`@design-css/styles`](../packages/styles/README.md) の README を参照。

例は React で書いている。Hono では `@design-css/react` を `@design-css/hono` に替え、状態は signal で持つ。

## CSS の読み込み

CSS は次の順に書く。

```css
@import "@design-css/styles/styles.css"; /* コンポーネント。必ず最初に書く */
@import "tailwindcss";
@import "./design.css"; /* デザイン。@design-css/styles/design.template.css をコピーして作る */
@import "@design-css/styles/page.css"; /* 省略可。ページ全体の文字と背景、フォーカスの枠 */
@import "@design-css/styles/tailwind.css"; /* 省略可。design.css の値を Tailwind のクラスで使う */
```

- `styles.css` を Tailwind より後に読み込むと、コンポーネントの CSS が utilities より優先され、クラスで上書きできなくなる
- 使うコンポーネントが少なく、CSS を減らしたい場合は、`styles.css` の代わりに、`base.css` と `button.css` などを読み込む。[CSS を減らす場合](../packages/styles/README.md#css-を減らす場合)を参照
- `page.css` は、`body` の背景・文字の色・書体・大きさ・行間を決める。コンポーネントだけを使う場合は読み込まない。その場合も、コンポーネントの文字の色はページから継承する
- `page.css` は、アプリで書いたリンクやボタンを、キーボードで選択したときの枠も `--ui-color-ring` の色にする。Tailwind のクラス（`outline-none` など）や、アプリの CSS で上書きできる。`tailwindcss` より後に読み込む。先に読み込むと、Firefox ではブラウザの標準の枠になる
- `tailwind.css` は、変数の名前から `--ui-color-` などを除いた名前のクラスを足す。`text-fg-muted`、`bg-surface-muted`、`rounded-md`、`shadow-floating` など。Tailwind の `text-sm` などの大きさと、`p-4` などの余白も、`design.css` の値になる

## 注意点

- Dialog と Drawer は、書いた場所に描画する。`<form>` の中に置くと、Dialog や Drawer の中の入力欄で Enter を押したときに、外側のフォームが送信される。`<form>` の外に置く
- Dialog の幅は、`Dialog.Content` の `className` で変える（`max-w-96` など）
- Breadcrumbs の中に TanStack Router の `Link` を置く場合は、`activeOptions={{ exact: true }}` を指定する。指定しないと、上の階層のリンクにも `aria-current="page"` が付き、読み上げで現在のページと区別できない
- Popover の余白と最大の幅は、`Popover.Content` の `className` で変える（`p-2`、`max-w-96` など）。標準は 16px と 20rem
- 1 つの Popover を複数のボタンで共用する場合は、`Popover.Trigger` を置かず、`Popover.Root` の `anchor` に押したボタンを渡す。開いている間だけ描画すればよい
- ほかのライブラリが描画する入力欄には、`data-scope="input" data-part="root"` を付けると、Input と同じ見た目になる。大きさやエラーの指定は、[`@design-css/react` の README](../packages/react/README.md#ほかのライブラリの入力欄)を参照
- Dialog の中でも使うフォームでは、ボタンを `Dialog.Footer` ではなく `Actions` に置ける。見た目は同じ
- 下部にメニューを固定する画面では、`:root` に `--ui-toast-offset-bottom` を書き、Toast の下端からの距離を変える。標準は `1rem`
- ページの上端や右端に固定した要素は、Dialog や Drawer を開いたときにスクロールバーの幅だけずれることがある（Windows など）。防ぐには `html { scrollbar-gutter: stable }` を書く。スクロールしない画面にも、スクロールバーの幅の余白が付く
- `page.css` を読み込まない場合は、`html { -webkit-text-size-adjust: 100% }` を書く。書かないと、iPhone を横に向けたときに、一部の文字だけが大きくなることがある。Tailwind の preflight を使っていれば、書かなくてよい
- `Field.ErrorText` は、`{error && <Field.ErrorText>…}` のように条件を付けず、いつも置く。エラーがない間は表示しない
- `<form action>` の送信が成功したあとに、NumberInput・DatePicker・Combobox・Select・FileUpload を空に戻す場合は、フォームの `key` を変える
- リセットボタンを置くフォームで、Checkbox・Switch・RadioGroup の値を使う側が持つ場合は、値も戻す。戻さないと、表示は変わらない。短い書き方の Select で、`clearable` を付けずに未選択から始める場合も同じ。`<form action>` を使わないフォームでは `onReset`、使うフォームではリセットボタンの `onClick` で戻す。`<form action>` では、送信が終わるたびに `onReset` も呼ばれるため
- Combobox の `open` を使う側が持つ場合は、`onOpenChange` を受け取ったら、すぐに `open` に反映する。通信のあとなど、遅らせて `false` にすると、外側の入力欄をクリックして離れたときに、フォーカスが元の欄に戻る（Tab で離れたときは戻らない）。通信の結果は、`open` とは別の状態で持つ
- `Icon` は `className` を受け取らない。中に置く svg に書く
- jsdom を使うテストでは、コンポーネントを表示することはできるが、Dialog・Drawer・Popover・Tooltip・Menu・Select・Combobox・DatePicker は開けない。`showModal`・`showPopover`・`ResizeObserver` がないため。開く操作のテストは、ブラウザで行う

## Hono 版で並べる同じコンポーネントの `key`

条件で消えるコンポーネントと同じ種類のコンポーネントを並べる場合は、**そのすべてに `key` を付ける。**

```tsx
{isRange.value && <DatePicker.Root key="period">…</DatePicker.Root>}
<DatePicker.Root key="issued">…</DatePicker.Root>
```

付けないと、上のコンポーネントを消したときに、下のコンポーネントが上のコンポーネントの状態を引き継ぐ。たとえば、上で開いていたカレンダーが下の欄に残る。消えるコンポーネントだけに `key` を付けても直らない。Hono の動作で、React では起きない。入力の途中の文字や開閉など、状態を持つコンポーネントすべてに当てはまる。

## 短い書き方

Select・Combobox・Alert・RadioGroup・Checkbox・Switch・Progress・Steps・FileUpload は、`Select.Root` などを組み立てずに、1 つのタグで書ける。

```tsx
<Select
  items={[
    { label: "管理者", value: "admin" },
    { label: "編集者", value: "editor" },
  ]}
  value={role}
  onValueChange={({ value }) => setRole(value)}
  placeholder="選択してください"
/>

<Combobox
  items={users}
  keywords={(user) => user.kana}
  value={userId}
  onValueChange={({ value }) => setUserId(value)}
  placeholder="担当者を検索"
  clearable
/>

<RadioGroup
  label="参加方法"
  items={[
    { label: "自由に参加", value: "open" },
    { label: "承認制", value: "approval", description: "管理者が承認すると参加できます。" },
  ]}
  value={policy}
  onChange={(event) => setPolicy(event.target.value)}
/>

<Checkbox checked={agreed} onChange={(event) => setAgreed(event.target.checked)}>同意する</Checkbox>
<Switch name="private" description="フォロワーだけに表示されます。">投稿を非公開にする</Switch>

<Alert tone="danger" role="alert">保存に失敗しました。</Alert>
<Alert tone="warning" title="期限切れ" actions={<Button size="sm">確認</Button>}>3 件あります。</Alert>

<Progress label="明細を読み込み中" showValue value={loaded} />

<Steps steps={["ファイル選択", "内容確認", "完了"]} step={step}>
  <Steps.Content index={0}>…</Steps.Content>
  <Steps.Content index={1}>…</Steps.Content>
  <Steps.Content index={2}>…</Steps.Content>
</Steps>
```

- Select の値は文字列で、未選択は `null`。`items` は文字列の配列でもよい。`items` にない値を渡すと、型エラーになる
- Combobox の `items`・値・`clearable` は、Select と同じ書き方。入力した文字での絞り込みは、コンポーネントの中で行う。`keywords` を指定すると、よみがななど、画面に表示しない文字でも検索できる
- Combobox は、入力した文字をすべて消すと選択が解除される。そのため、`clearable` を付けなくても、`onValueChange` の値が `null` になることがある
- Select の選択を解除するボタンは、`clearable` で付ける。付けた場合だけ、`onValueChange` の値が `null` になることがある
- `name` を指定すると、フォームで送信する。未選択の Select と Combobox は、送信する内容に含まれない
- 名前は、`Field.Root` の中では `Field.Label` で付ける。Field の外では、Select と Combobox は `aria-label`、RadioGroup は `label` か `aria-label` で付ける。ラベルを表示しない Checkbox と Switch も `aria-label` で付ける
- Checkbox と Switch の `className` と `style` は、ラベルを含む全体に付く。ほかの属性は、操作する要素に付く
- Progress の `value` は、終わりがわからない処理では `null` にする。名前は `label` か `aria-label` で必ず付ける。割合以外の値は、`min`・`max` を指定する
- Steps の `step` は 0 から数える。段階の数と同じ値にすると、すべて完了になる。`linear={false}` を付けると、段階を押して移動できる
- Alert のアイコンは `icon={false}` で消す。箇条書きは、中に `Alert.List` を書く

次の場合は、`Select.Root` や `Alert.Root` などを組み立てる。短い書き方の中身も同じコンポーネントなので、見た目と動きは変わらない。

| コンポーネント | 組み立てる場合 |
|---|---|
| Select | 複数選択、候補のグループ分け、候補の中のアイコン。組み立てる場合の値は、文字列の配列 |
| Combobox | 複数選択、候補のグループ分け、サーバーでの検索、候補にない文字の入力（`allowCustomValue`）、候補の中のアイコン |
| RadioGroup | 項目の中や間に、ほかのコンポーネントを置く |
| Checkbox・Switch | ラベルや補足文の要素に属性を付ける。`Checkbox.Group` は、短い書き方の Checkbox も囲める |
| Alert | 標準以外のアイコン、見出しや本文の要素への属性の指定 |
| Progress | 「3 / 10 件」のような、数字以外を含む文 |
| FileUpload | ドロップする場所を置かずにボタンだけにする、選択した画像を並べて表示する。`FileUpload.Context` で選択中のファイルを読む |
| Steps | 一部の段階だけを押せなくする、一覧に `aria-label` を付ける |

## 日付の入力

```tsx
<DatePicker.Root value={value} onValueChange={(details) => setValue(details.value)}>
  <DatePicker.Control>
    <DatePicker.Input />
    <DatePicker.Trigger />
  </DatePicker.Control>
  <DatePicker.Content />
</DatePicker.Root>
```

値は `["2026-12-28"]` の形の配列。期間は `selectionMode="range"` を指定し、`<DatePicker.Input />` の後ろに `<DatePicker.RangeSeparator />` と `<DatePicker.Input index={1} />` を置く。値は `[開始日, 終了日]` で、未入力の側は空の文字列になる。

| 入力 | 扱い |
|---|---|
| `2026/12/28`、`2026-12-28`、`2026.12.28`、`2026年12月28日`、`20261228` | その日付になる。全角でもよい |
| `12/28` | 今年の 12 月 28 日になる。欄を離れると年まで表示する |
| `1228`、`26/12/28`、`2026/2/30` | 日付として扱わず、元の値に戻す |

- 年を省いた場合は、過去の日付でも今年にする。いちばん近い日付を選ぶ方法は、時期によって結果が変わり、年の間違いに気づきにくいため
- Enter は、1 回目で日付を確定し、2 回目でフォームを送信する
- 文字をすべて消すと、選択を解除する
- `name` を指定すると送信する。期間は同じ名前で 2 つ送信し、未入力の場合は空の文字列を送信する

## 金額と数量の入力

```tsx
<Field.Root>
  <Field.Label>金額</Field.Label>
  <NumberInput unit="円" min={1} value={amount} onValueChange={({ value }) => setAmount(value)} />
</Field.Root>
```

値は、桁区切りのない文字列（`"1234567"`）。未入力は `""`。標準では 0 以上の整数だけを入力でき、小数は `fractionDigits`、マイナスは `allowNegative` で指定する。`name` を指定すると、同じ形の値を送信する。

| 入力 | 扱い |
|---|---|
| `1,234`、`１２３４`、`¥1,234`、`1,234円`（`unit="円"` の場合） | `"1234"` になる |
| `007`、`1234.00` | `"7"`、`"1234"` になる |
| `△1,234`、`▲1,234`、`(1,234)` | `allowNegative` を指定した欄では `"-1234"` になる。指定していない欄では、数字として扱わない |
| `12a`、`1e5`、`1 2` | 数字として扱わない |
| `min`・`max` の外の値、`allowNegative` のない欄の `-5`、桁数を超えた小数 | 値として渡し、エラーにする |

- 数字として読める間は、入力のたびに `onValueChange` を呼ぶ。条件に合わない値も渡すので、`noValidate` のフォームでは使う側で検証する
- 日本語入力の変換中は呼ばず、確定したときに呼ぶ
- 数字として扱わない文字が残っている間は、欄をエラーにする。欄を離れるか Enter を押すと、フォーカスしたとき（Enter を押したあとは、そのとき）の値に戻す
- Enter は、読める値なら確定と同時にフォームを送信する。読めない文字なら、元の値に戻すだけで送信しない
- 増減のボタンはない。ホイールと上下の矢印キーでも値は変わらない
- JavaScript で正確に扱える整数（約 9,007 兆）より大きい値も、桁を変えずに扱う。`min`・`max` にそれより大きい値を指定する場合は、`max="99999999999999999999"` のように文字列で書く

`noValidate` のフォームでは、欄のエラーがあっても送信される。数字として扱わない文字が残っている場合、送信される値は次のとおり。

| 送信の方法 | 送信される値 |
|---|---|
| 送信ボタン | 欄を離れるので、フォーカスしたときの値に戻してから送信する |
| Enter | 送信しない。もう一度押すと、元に戻した値を送信する |
| ショートカットなどから `requestSubmit()` を呼ぶ | 最後に読めた値を送信する。防ぐには、送信の処理で `form.checkValidity()` を確認する |

## ファイルの選択

```tsx
<Field.Root required invalid={!!error}>
  <Field.Label>領収書</Field.Label>
  <FileUpload
    name="receipt"
    accept="image/*,.pdf"
    maxFiles={3}
    maxFileSize={10 * 1024 * 1024}
    acceptedFiles={files}
    onFileChange={({ acceptedFiles }) => setFiles(acceptedFiles)}
  />
  <Field.HelperText>画像か PDF を 3 件まで。1 件 10 MB まで。</Field.HelperText>
  <Field.ErrorText>{error}</Field.ErrorText>
</Field.Root>
```

- 名前は `Field.Label` で付ける。Field の外では `aria-label` で付ける
- `maxFiles` の標準は 1 件。1 件のときに選択し直すと、入れ替わる。2 件以上では、前に選択した分に足す
- `accept` には、拡張子も書く（`.csv,text/csv` など）。Windows では、CSV の形式が Excel のものになることがある
- 形式・大きさ・件数に合わないファイルは、理由と一緒に一覧に表示し、送信しない。条件は `Field.HelperText` に書いておく
- 形式と大きさは、サーバーでも検証する。形式は、ファイルの名前とブラウザの判定だけで決めている
- 送信するファイル名は変えない。Mac で付けた名前は、濁点が分かれた文字のことがある。サーバーで検索や比較に使う場合は、`name.normalize("NFC")` でそろえる
- フォルダのドロップには対応していない。中のファイルは追加されない

## 見出しの大きさとレベル

書き方の例は、`@design-css/react` と `@design-css/hono` の README にある。

- レベルを指定しない場合は、`size` に合わせて `h1`・`h2`・`h3` になる。見た目のために `size` を変えると、レベルも変わる。レベルを変えない場合は `asChild` を使う
- レベルの順番が正しいかどうかは確認しない。`h1` がないページや、`h2` の次が `h4` になっているページでも、警告は表示されない
- 文字の大きさは `--ui-heading-size-sm`・`--ui-heading-size-md`・`--ui-heading-size-lg`、行間は `--ui-leading-heading`、太さは `--ui-font-semibold` で決まる。行間は Card と Dialog の見出しにも、太さは Alert などの見出しや選択中の項目にも使われる
- Heading だけ太さを変える場合は、`@layer ui.design` に次のように書く

```css
@layer ui.design {
  [data-scope="heading"][data-part="root"] {
    font-weight: 700;
  }
}
```

- 長い英単語や URL は、途中で折り返す。`page.css` を読み込んでいなくても同じ

## 区切り線

`Separator` は横の線を引く。`orientation="vertical"` では縦の線になり、横に並べた要素（`display: flex` の中）の間に置く。

- 前後の余白はない。並べる側の `gap` などで指定する
- 標準では読み上げない。見出しがなく、線だけで内容が分かれる場合は、`decorative={false}` を指定する
- Menu の中では `Menu.Separator` を使う

## キーボードのキーの表示

`Kbd` は、文、Button、Menu の項目、Tooltip の中に置ける。置いた場所の行の高さは変わらない。組み合わせは、キーごとに `Kbd` を分けて並べる。

```tsx
<Menu.Item value="search">
  検索 <Kbd>⌘</Kbd> <Kbd>K</Kbd>
</Menu.Item>
```

- Menu の項目の中では、右端に寄る
- キーを押したときの処理は含まない。`useHotkey` を使う
- Button や Menu の項目の中では、キーも名前の一部として読み上げられる。読み上げない場合は `aria-hidden="true"` を指定し、ボタンの `aria-keyshortcuts` でキーを伝える

## 開閉する表示

書き方の例は、`@design-css/react` と `@design-css/hono` の README にある。

- ページ内検索で閉じた内容が見つかった場合と、閉じた内容の中の要素へリンクで移動した場合は、ブラウザが自動で開く。このときも `onOpenChange`・`onValueChange` が呼ばれる
- `open` や `value` を渡し、`onOpenChange` や `onValueChange` で値を変えなければ、開閉しない
- `Accordion` で `multiple` を指定しない場合は、`value` に 2 つ以上渡しても、先頭の項目だけが開く
- 見出しとして扱う場合は、中に見出しを置く。文字の大きさと太さは変わらない

```tsx
<Accordion.ItemTrigger>
  <h3>締め日はいつですか</h3>
</Accordion.ItemTrigger>
```

- `Collapsible.Trigger` と `Accordion.ItemTrigger` は `<summary>` で、ボタンには変えられない。離れた場所のボタンで開閉する場合は、`open` を指定する
- 閉じている間も、中身は描画されている。入力した値は残る

## 選択する部品の使い分け

| 部品 | 選択できる数 | フォームでの送信 | 使う場面 |
|---|---|---|---|
| `SegmentGroup` | 必ず 1 つ | できる | 短い選択肢が 2〜5 個。一覧とカードの切り替え、端数処理など |
| `RadioGroup` | 必ず 1 つ | できる | 選択肢の文字が長い場合や、補足文を付ける場合 |
| `Select` | 1 つか複数 | できる | 選択肢が 6 個以上の場合や、置く場所が狭い場合 |
| `Checkbox.Group` | 複数 | できる | フォームで複数を選択する場合 |
| `ToggleGroup` | 0 個か 1 つ。`multiple` で複数 | できない | 押すとすぐに反映される操作。一覧の絞り込み、文字の書式など |
| `Tabs` | 必ず 1 つ | できない | 選択に合わせて、すぐ下の内容を入れ替える場合 |

- 同じデータの並べ方だけを変える場合は `SegmentGroup`、タブごとに違う内容を表示する場合は `Tabs` を使う。`Tabs` は、読み上げソフトに「タブ」と「タブの内容」の対応が伝わる
- `ToggleGroup` は、選択中の項目をもう一度押すと外れる。必ず 1 つを選択する場合は `SegmentGroup` を使う

## 時刻の入力

`TimeInput` の値は `"09:30"` の形の文字列で、未入力は `""`。

| 入力 | 扱い |
|---|---|
| `9:30`、`0930`、`930`、`9時30分`、`9時半` | `"09:30"` になる。全角でもよい |
| `9`、`9時` | `"09:00"` になる |
| `午後3時`、`3:00 PM` | `"15:00"` になる |
| `09:30:00` | 秒が `00` の場合だけ、`"09:30"` になる |
| `24:00`、`9:60`、`12345` | 時刻として扱わず、元の値に戻す |
| `min`・`max` の外の時刻 | 値として渡し、エラーにする |

- `onValueChange` は、欄を離れるか Enter を押したときに呼ぶ。入力の途中では呼ばない
- Enter は、1 回目で時刻を確定し、2 回目でフォームを送信する
- 30 分ごとのように、決まった時刻から選択する場合は `Select` を使う

日時を一緒に入力する場合は、`Fieldset` の中に `DatePicker` と `TimeInput` を並べる。

```tsx
<Fieldset.Root>
  <Fieldset.Legend>公開日時</Fieldset.Legend>
  <Field.Root>
    <Field.Label>日付</Field.Label>
    <DatePicker.Root value={date} onValueChange={(details) => setDate(details.value)}>
      {/* 中は「日付の入力」と同じ */}
    </DatePicker.Root>
  </Field.Root>
  <Field.Root>
    <Field.Label>時刻</Field.Label>
    <TimeInput value={time} onValueChange={(details) => setTime(details.value)} />
  </Field.Root>
</Fieldset.Root>
```

両方を入力した場合だけ、`${date[0]}T${time}` で `"2026-12-28T09:30"` になる。タイムゾーンは含まれないので、サーバーに送る前に `+09:00` などを付ける。

## タグの入力

`TagsInput` の値は、文字列の配列。

| 操作 | 動作 |
|---|---|
| Enter、入力欄を離れる | 入力中の文字をタグにする。文字がない場合の Enter は、フォームを送信する |
| `,`、`、` の入力 | その前までの文字をタグにする |
| 改行・タブ・カンマ・読点を含む文字の貼り付け | 分割して、それぞれをタグにする。表計算ソフトの列も貼り付けられる |
| 何も入力していない状態の Backspace | 最後のタグを外す。押し続けて文字を消した場合は外さない |
| すでにあるタグの入力 | 追加しない |
| `max` を超える入力 | 入力欄に残してエラーにする。フォームは送信できない |

- 日本語入力の変換を確定する Enter では、タグを追加しない
- 前後の空白は除く。全角と半角、大文字と小文字は、別のタグとして扱う
- 形式の確認（メールアドレスなど）はしない。`onValueChange` で確認し、`invalid` と `Field.ErrorText` で伝える

## Tooltip・Popover・HoverCard の使い分け

| 部品 | 表示する操作 | 中のリンクやボタン | 使う場面 |
|---|---|---|---|
| `Tooltip` | マウスを乗せる、フォーカス | 置けない | アイコンだけのボタンの名前や、短い補足 |
| `HoverCard` | マウスを乗せる、フォーカス | 置ける | リンク先の情報。担当者、取引先、申請の概要など |
| `Popover` | ボタンを押す | 置ける | 入力欄のある表示や、必須の情報。タッチでも表示する場合 |

- `Tooltip` と `HoverCard` は、タッチでは表示されない。`HoverCard` には、リンク先の画面でも確認できる情報だけを置く
- `HoverCard.Content` は `HoverCard.Trigger` のすぐ後ろに置く。間にほかのリンクを置くと、Tab で中に移る前に、そのリンクに移る
- `HoverCard.Content` は `<div>` なので、`<p>` の中には置けない。文の途中に置く場合は、段落を `<div>` にする
- `HoverCard` の中に入力欄を置かない。マウスが離れると閉じる

## 右クリックのメニュー

`Menu.Trigger` の代わりに `Menu.ContextTrigger` を置くと、囲んだ範囲を右クリックした位置に開く。中の項目の書き方は、ボタンから開く `Menu` と同じ。

```tsx
const [id, setId] = useState<string | null>(null);

<Menu.Root aria-label="請求書の操作" onTriggerValueChange={({ value }) => setId(value)}>
  <Table.Root>
    <Table.Body>
      {invoices.map((invoice) => (
        <Menu.ContextTrigger key={invoice.id} value={invoice.id} asChild>
          <Table.Row>…</Table.Row>
        </Menu.ContextTrigger>
      ))}
    </Table.Body>
  </Table.Root>
  <Menu.Content>
    <Menu.Item value="copy" onSelect={() => copy(id)}>複製</Menu.Item>
    <Menu.Item value="delete" tone="danger" onSelect={() => remove(id)}>削除</Menu.Item>
  </Menu.Content>
</Menu.Root>;
```

- **右クリックできることは画面からわからない。** 同じ操作を「…」のボタンなどからもできるようにする。項目を 1 つのコンポーネントにまとめ、`Menu.Trigger` を置いた別の `Menu.Root` でも使う
- 1 つの `Menu.Root` には、`Menu.Trigger` と `Menu.ContextTrigger` のどちらかだけを置く。両方を置くと、ボタンから開いたときの位置が決まらない
- 範囲が 1 つなら、`value` は不要
- タッチでは、約 0.7 秒の長押しで開く。Android では、ブラウザの長押しと同じ時間で開く
- キーボードでは、範囲の中のリンクやボタンにフォーカスがあるときに、Shift+F10 かメニューキーで開く
- 入力欄の上では開かず、ブラウザのメニューを表示する。リンクの上では開くので、「新しいタブで開く」などのブラウザの項目は使えなくなる
- `aria-label` は、メニューの名前として読み上げられる

## コマンドパレットの検索と項目

書き方の例は、`@design-css/react` と `@design-css/hono` の README にある。

- `keywords` を指定すると、よみがななど、画面に表示しない文字でも検索できる。大文字と小文字、全角と半角、ひらがなとカタカナは区別しない
- `keys` は表示だけで、キーを押しても実行しない。キーで実行する処理は `useHotkey` で登録する
- `Dialog.Root` に `unmountOnExit` を付けると、開き直したときに、前に入力した文字が消える
- 項目の中身を変える場合は、子に関数を渡す。`<Command items={items}>{(item) => …}</Command>`

サーバーで検索する場合は、`filter={false}` を付け、`onInputValueChange` で `items` を変える。`loading` を付けている間は、読み込み中と表示する。

```tsx
<Command
  items={results}
  filter={false}
  loading={isLoading}
  onInputValueChange={({ inputValue }) => search(inputValue)}
  onSelect={({ value }) => open(value)}
/>
```

項目をリンクにする場合は、`Command.Root` から組み立てる。絞り込みも自分で行う。子には `<a>` かルーターの `Link` を渡す。このライブラリの `Link` を渡すと、文中のリンクの見た目になる。

```tsx
<Command.Root inputValue={query} onInputValueChange={({ inputValue }) => setQuery(inputValue)}>
  <Command.Input placeholder="ページを検索" />
  <Command.List>
    {pages
      .filter((page) => page.title.includes(query))
      .map((page) => (
        <Command.Item key={page.url} value={page.url} asChild>
          <a href={page.url}>{page.title}</a>
        </Command.Item>
      ))}
  </Command.List>
  <Command.Empty />
</Command.Root>
```

## 領域の大きさの保存と非表示

書き方の例は、`@design-css/react` と `@design-css/hono` の README にある。

大きさを保存する場合は、`onResizeEnd` で受け取る。ドラッグ中に何度も呼ばれる `onResize` ではなく、離したときに呼ばれる `onResizeEnd` を使う。

```tsx
// サーバーで Cookie を読み、defaultSize に渡す
<Splitter.Root
  panels={panels}
  defaultSize={savedSize ?? [30, 70]}
  onResizeEnd={({ size }) => {
    document.cookie = `split=${JSON.stringify(size)}; path=/; max-age=31536000`;
  }}
>
```

- サーバーで描画する場合は、Cookie に保存する。`localStorage` はサーバーで読めないので、画面の表示後に境界が動く
- `defaultSize` は、すべての領域の割合を数値で指定する。`"240px"` のような指定では、画面の表示後に境界が 1px 未満動くことがある

領域を隠す場合は、`collapsible` を付け、`size` で大きさを渡す。大きさが 0 の領域は、中の入力欄やリンクに移動できない。境界で Enter を押しても、隠したり戻したりできる。

```tsx
const [size, setSize] = useState([30, 70]);
const isOpen = size[0] !== 0;

<Button onClick={() => setSize(isOpen ? [0, 100] : [30, 70])}>
  {isOpen ? "一覧を非表示" : "一覧を表示"}
</Button>
<Splitter.Root
  panels={[{ id: "list", minSize: 20, collapsible: true }, { id: "detail" }]}
  size={size}
  onResize={(details) => setSize(details.size)}
>
```

- `ResizeTrigger` の `aria-label` は、読み上げられる名前。省略すると「幅を調整」か「高さを調整」になる
- 矢印キーで 1%、Shift と一緒なら 10% 動く。`keyboardResizeBy` で変えられる
- ドラッグ中のマウスカーソルは、Zag.js が `<style>` を追加して変える。CSP で `<style>` を制限している場合は、`nonce` を渡す
- スマートフォンの幅では、左右に分けると狭い。縦に並べるか、片方だけを表示する

## 階層の表示の読み込みと組み立て

書き方の例は、`@design-css/react` と `@design-css/hono` の README にある。

子を後から読み込む場合は、`children` に空の配列を渡し、`loadChildren` を指定する。開いたときに 1 回だけ呼ばれ、読み込みが終わると開く。失敗すると閉じたままになり、もう一度開くと呼び直す。

```tsx
<TreeView
  items={[{ label: "営業部", value: "sales", children: [] }]}
  aria-label="部署"
  loadChildren={(item, { signal }) => fetchTeams(item.value, signal)}
  onLoadChildrenError={() => toaster.create({ title: "読み込めませんでした", type: "error" })}
/>
```

項目をリンクにする場合や、名前を変更できるようにする場合は、`TreeView.Root` から組み立てる。階層をたどるコンポーネントを 1 つ書き、自分自身を呼び出す。

```tsx
type Page = { id: string; title: string; children?: Page[] };

const collection = createTreeCollection<Page>({
  nodeToValue: (page) => page.id,
  nodeToString: (page) => page.title,
  rootNode: { id: "", title: "", children: pages },
});

function PageNode({ node, indexPath }: { node: Page; indexPath: number[] }) {
  return (
    <TreeView.NodeProvider node={node} indexPath={indexPath}>
      {node.children ? (
        <TreeView.Branch>
          <TreeView.BranchControl>
            <TreeView.BranchIndicator />
            <TreeView.BranchText>{node.title}</TreeView.BranchText>
          </TreeView.BranchControl>
          <TreeView.BranchContent>
            <TreeView.BranchIndentGuide />
            {node.children.map((child, index) => (
              <PageNode key={child.id} node={child} indexPath={[...indexPath, index]} />
            ))}
          </TreeView.BranchContent>
        </TreeView.Branch>
      ) : (
        <TreeView.Item asChild>
          <a href={`/pages/${node.id}`}>
            <TreeView.ItemText>{node.title}</TreeView.ItemText>
          </a>
        </TreeView.Item>
      )}
    </TreeView.NodeProvider>
  );
}

<TreeView.Root collection={collection}>
  <TreeView.Tree aria-label="ページ">
    {pages.map((page, index) => (
      <PageNode key={page.id} node={page} indexPath={[index]} />
    ))}
  </TreeView.Tree>
</TreeView.Root>;
```

- 名前を変更できるようにする場合は、`Item` と `BranchControl` の中に `TreeView.NodeRenameInput` を置き、`Root` に `canRename` と `onRenameComplete` を渡す。F2 で変更を始め、Enter で確定し、Esc でキャンセルする
- F2 は画面からわからず、タッチでは押せない。`TreeView.Context` の `startRenaming` を、メニューなどからも呼べるようにする
- 行を押すと、選択と同時に開閉する。選択だけにする場合は、`expandOnClick={false}` を指定する。開閉は → と ← でできる
- 文字を入力すると、その文字で始まる項目に移る。日本語の名前には、キーボードの文字と一致しないので移れない
- 一覧の高さを決める場合は、`TreeView.Root` を囲む要素ではなく、`TreeView.Tree` に `style` で指定する

## 左のメニューの開閉

`AppShell.Root` に `sidebarDrawer` を指定したときの、細かい動作を説明する。書き方の例は、`@design-css/react` と `@design-css/hono` の README にある。

- メニューは、幅が 48rem 未満の画面で隠れる。サーバーで描画した HTML のままで、画面の幅に合わせて表示される
- 中のリンクを押すと閉じる。新しいタブで開く操作では閉じない。リンク以外の項目で閉じる場合は、`AppShell.SidebarCloseTrigger` に `asChild` で渡す
- 開いた状態で画面が広くなると、自動で閉じ、横に並ぶ表示に戻る
- 開いたときの幅は、`AppShell.Sidebar` の幅と同じ。`className` で変更できる
- 読み上げの名前は「メニュー」。変更する場合は、`AppShell.Sidebar` に `aria-label` を指定する
- 開閉の状態をアプリで持つ場合は、`sidebarOpen` と `onSidebarOpenChange` を指定する

広い画面でもメニューを隠せるようにする場合は、アプリで状態を持ち、48rem 以上の画面だけに `display: none` を指定する。中の状態は残る。次の例は Tailwind CSS の書き方で、`md` が 48rem にあたる。

```tsx
const [isCollapsed, setIsCollapsed] = useState(false);

<AppShell.Root sidebarDrawer>
  <AppShell.Sidebar className={isCollapsed ? "md:hidden" : undefined}>…</AppShell.Sidebar>
  <AppShell.Main>
    <AppShell.Header>
      <AppShell.SidebarTrigger asChild>
        <IconButton label="メニューを開く">{menuIcon}</IconButton>
      </AppShell.SidebarTrigger>
      <IconButton
        className="max-md:hidden"
        label="メニューの表示"
        aria-expanded={!isCollapsed}
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        {menuIcon}
      </IconButton>
    </AppShell.Header>
  </AppShell.Main>
</AppShell.Root>;
```

`hidden` 属性は使わない。狭い画面で、メニューを開いても表示されなくなる。

## Drawer のスクロールと幅

書き方の例は、`@design-css/react` と `@design-css/hono` の README にある。

- `Drawer.Body` は、`Drawer.Content` の直下か、直下に置いた 1 つの要素（`<form>` など）の直下に置く。それより深い場所に置くと、`Drawer.Body` の中だけではなく、全体がスクロールする
- `Drawer.Body` を使わない場合は、見出しと `Drawer.Footer` も一緒にスクロールする
- 高さが 480px 未満の画面では、`Drawer.Body` を使っていても、全体がスクロールする
- 左右の Drawer では、`Drawer.Body` の中身が短くても、`Drawer.Footer` は画面の下端に表示される
- `placement="bottom"` は画面の幅いっぱいに表示する。PC で幅を狭くする場合は、`Drawer.Content` の `className` に `max-w-lg` などを指定する。中央に表示される
- 画面の端に接する辺には、iPhone のノッチやホームバーの分の余白を足す。使うには、ページの `<meta name="viewport">` に `viewport-fit=cover` を指定する
- 中に置いた `Sidebar.Content` は、項目の文字の左端が見出しとそろう。余白を書く必要はない
- 余白、見出しの大きさ、説明の色は、Dialog の変数（`--ui-dialog-padding`・`--ui-dialog-title-size`・`--ui-dialog-description-fg`）で決まる

## 下線だけの入力欄

`Input`・`Field.Input`・`PasswordInput` に `flushed` を指定すると、枠と背景がなくなり、下線だけになる。

```tsx
<Field.Root>
  <Field.Label>メールアドレス</Field.Label>
  <Field.Input flushed type="email" name="email" />
</Field.Root>
<PasswordInput flushed aria-label="パスワード" />
```

- フォーカスすると、下線が 2 倍の太さになり、`--ui-color-ring` の色に変わる。エラーのある欄では `--ui-color-invalid` の色のまま太くなる
- 無効の欄には、ほかの入力欄と同じ背景（`--ui-input-disabled-bg`）を付ける
- `Textarea` や `Select` など、ほかの入力欄にはない

フォーカス中の下線の色だけを変える場合は、`@layer ui.design` に次のように書く。

```css
@layer ui.design {
  [data-flushed]:is(:focus-visible, :has(> [data-part="input"]:focus-visible)):not([aria-invalid="true"], [data-invalid]) {
    border-color: var(--ui-color-fg-soft);
  }
}
```

## Table の行の高さ

```tsx
<Table.Root size="sm">
```

`sm` は、行を 48px から 36px、見出しを 40px から 32px に詰める。文字の大きさと左右の余白は変わらない。枠線の太さが 1px のデザインでは、`xs` のボタンを置いても行の高さは変わらない。

## Table の列の固定

```tsx
<Table.Root pinnedColumns={2}>
```

左端から 3 列まで固定できる。2 列目からの位置は、コンポーネントが見出しの幅を測って決める。

- 固定した列が、表の見えている幅の半分を超える場合は固定しない。残りの列がほとんど見えなくなるため。幅が広がると固定する
- キーボードでフォーカスしたコンポーネントが固定した列の下に隠れる場合は、見える位置までスクロールする
- 合計の行のように `colSpan` を使う場合は、固定する列の数と同じ数にする。2 列を固定するなら `<Table.Cell colSpan={2}>合計</Table.Cell>` と書き、残りは別のセルにする。数が違うセルは固定しない
- 固定した列には、下を通る列が透けないように背景を塗る。`plain` ではページの背景の色、`outline` と、Dialog・Drawer・Popover の中では面の色になる。ほかの色の上に `plain` の表を置く場合は、`outline` を使う

## 入力エラーのある欄へのフォーカスの移動

エラーがあったときに、`focusFirstInvalid` にフォームを渡す。`aria-invalid="true"` の付いた最初の欄にフォーカスを移し、ラベルも見える位置までスクロールする。どの方法で検証していても使える。

```tsx
const submit = async (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  const form = event.currentTarget;
  const errors = await save(new FormData(form));
  setErrors(errors);
  if (Object.keys(errors).length > 0) focusFirstInvalid(form);
};
```

- `await` のあとでは `event.currentTarget` が `null` になる。先に変数に入れる
- `@design-css/react/functions` か `@design-css/hono/functions` から読み込む。React も Hono も使わないアプリでは `@design-css/core/functions`
- `form` のほか、欄を囲む要素なら何でも渡せる。エラーの欄がなければ何もしない
- 画面の上部にヘッダーを固定している場合は、CSS で `html { scroll-padding-top: 4rem }` のように、ヘッダーの高さを指定する
- スクロールは動きを付けずに行う

`useActionState` や `startTransition` のように、エラーが画面に出るまでの時間が決まらない場合は、`useEffect` の中で呼ぶ。

```tsx
const form = useRef<HTMLFormElement>(null);
const [errors, action] = useActionState(save, {});
useEffect(() => focusFirstInvalid(form.current), [errors]);
```

React Hook Form は、標準で、登録した順の最初のエラーの欄にフォーカスを移す。両方が動くとフォーカスが 2 回移ることがあるので、`shouldFocusError` を `false` にする。

```tsx
const { handleSubmit } = useForm({ shouldFocusError: false });
<form onSubmit={handleSubmit(save, (_, event) => focusFirstInvalid(event?.target))}>
```

## 候補の一覧の表示

Select・Menu・Combobox の候補の一覧と、DatePicker のカレンダーは、`body` の直下に移さず、書いた場所に描く。開いている間だけ、ブラウザの popover の機能（`popover="manual"`）で最前面に表示する。処理は `packages/core/src/top-layer/` と `packages/react/src/components/top-layer/` にある。

- `data-theme` やデザインの変数を一部の要素に書いた場合も、その中の候補の一覧に反映される。使う側の指定は不要
- 親の `overflow: hidden` で切れない。Dialog と Drawer の中では、その上に表示される
- 文字の大きさや太さなどは、周りの指定を継承しない
- Dialog と Drawer は、背面を押したときに、中で popover が開いているかを調べる（`:popover-open`）。開いていれば閉じない。コンポーネントの種類は見ないので、あとからコンポーネントを足しても同じ動作になる。Tooltip と Toast のように、外側のクリックで閉じるものではない場合は、`data-top-layer="passive"` を付けて対象から外す
- Popover も、同じ印を見て、中の一覧だけを閉じる。一覧を開いている間は、透明な面を画面全体に敷く。このため、1 回目のクリックでは、外側のボタンやリンクは反応しない

書いた場所に描くため、次の点に注意する。

- `Menu.Root` は要素を描画しないので、一覧がボタンの隣の要素になる。閉じている間も HTML に残る。`:last-child` や、隣の要素との間に余白を付ける CSS を使う場合は、`div` で囲む
- `p` や `button` の中には置けない

対応しているブラウザは、[制限と未確認の内容](limitations.md#対応ブラウザ)にある。

## 見た目の種類

Alert・Tabs・Table は、デザインによって標準の見た目が根本から違う。種類を 2 つずつ用意し、どちらを標準にするかを `design.css` で選ぶ。対応していないブラウザでは、標準の種類で表示する（[対応ブラウザ](limitations.md#対応ブラウザ)）。

| コンポーネント | 変数 | 種類 | 見た目 |
|---|---|---|---|
| Alert | `--ui-alert-emphasis` | `surface`（標準） | 背景と枠に tone の色を付ける |
| | | `outline` | 背景は面の色のまま、アイコンだけに tone の色を付ける |
| Tabs | `--ui-tabs-emphasis` | `subtle`（標準） | 選択中のタブを四角い面で示す |
| | | `plain` | 選択中のタブに線を引く |
| Table | `--ui-table-emphasis` | `plain`（標準） | 行の間の線だけを引く |
| | | `outline` | 外枠と角丸で囲み、見出しに淡い背景を付ける |

`design.css` には種類の名前を書く。

```css
:root {
  --ui-alert-emphasis: outline;
  --ui-tabs-emphasis: plain;
  --ui-table-emphasis: outline;
}
```

使う側は `<Alert.Root emphasis="surface">`、`<Tabs.Root emphasis="subtle">` のように、コンポーネントごとに別の種類を指定できる。

### 変数を書く場所

`@container style()` は、親の要素の値を調べる。

- `:root` のほか、画面の一部を囲む要素に書くと、その中の Alert・Tabs・Table の標準が変わる
- Alert と Table は、コンポーネント自身の `style` に変数を書いても変わらない。1 つだけ変える場合は `emphasis` を使う
- Tabs は `Tabs.Root` の `style` に書いても変わる。種類を使うのが `Tabs.Root` の中のコンポーネントのため

## 色の名前

- `-solid` は塗りの色、`-solid-fg` はその上の文字の色
- `-subtle` は淡い背景の色、`-fg` はその上の文字の色
- `-text` は、背景のない面に置く文字とアイコンの色。省略すると `-fg` と同じ色になる
- `-solid` は上に文字を載せる色なので、面の上のアイコンには使わない
