# CSS の変数と @layer の整理（議論用）

2027-01-02 時点の main（fa602d2、61 コンポーネント）を調べた結果と、決めたい論点。CSS はまだ変更していない。決まった内容は [decisions.md](decisions.md) に移し、このファイルは削除する。

「レイヤー」には 2 つの意味があるので、分けて書く。

- **変数の階層**: どの変数が、どの変数を参照するか
- **`@layer`**: 同じプロパティを複数の CSS が指定したときに、どれを優先するか

## 決まったこと

### 入れ子の角丸（2027-01-02）

角丸の中に角丸がぴったり入る場所では、中の角丸を「外の角丸 − padding」で計算する。枠線があれば、その太さも引く。`--ui-radius-sm` より小さくはしない。

- 対象は、Tabs（`subtle`）のタブ、SegmentGroup の項目、Select・Combobox・Menu・Command の項目。Card や Dialog のように padding が広い場所は対象にしない
- 候補の一覧の項目の角丸は `options.css` の 1 か所にあるが、外の角丸は置く場所で変わる。Command を Dialog の直下に置くと、外は `--ui-radius-lg` になる。外側が内部用の変数で角丸を渡し、項目がそれを使って計算する
- 対象にしないもの: DatePicker の日（専用の `--ui-date-radius` がある）、ToggleGroup（枠線を共有し、中の角丸が 0）、Sidebar（外に角丸がない）、TreeView（自分では外枠を持たない）
- 未確認: 入力欄の中の小さいボタン（PasswordInput の表示の切り替えなど）。変更するときに見て決める
- `design.css` の変数は増やさない
- 理由: Apple の [ConcentricRectangle](https://developer.apple.com/documentation/swiftui/concentricrectangle.md) と同じ考え方。`sm`・`md`・`lg` から選ぶ今の方法では、3 つの値が離れたデザインで角がずれる（確認用の paws-and-paths は、Tabs の外が 24px、中が 8px）
- 見た目の変化: Tabs の中の角丸が、雛形は 6px から 8px、hisui は 6px から 4px、paws-and-paths は 8px から 20px になる。メニューの項目は、今あるデザインでは変わらない

### プライマリーカラー（2027-01-02）

`accent` を `primary` に改名する。`--ui-color-accent-*`、`tone="accent"`、Tailwind の `accent-*` のクラスが対象。別の変数としては足さない。

- hisui の主な操作の色を、黒からティール（今の `accent` の色）に変える。hisui の `--ui-button-bg`・`-bg-hover`・`-fg` と `--ui-checked-bg`・`-fg` の 5 行は削除する
- 理由: 手元の 5 つのデザインすべてで、主な操作の色と `accent` が同じになり、2 つに分ける意味がなくなった。shadcn/ui・Mantine・daisyUI も `primary` と呼ぶ。shadcn/ui の `accent` はホバーの背景などに使う色なので、今の名前だと混同しやすい
- 使う側の書き方が変わるので、次に公開するときは 2 番目の数字を上げる

### 選択中の色（2027-01-02）

`--ui-checked-bg` と `--ui-checked-fg` をなくし、Checkbox・Radio・Switch・Slider・Progress・Steps・Timeline・Toggle・DatePicker・Tabs の線は、プライマリーカラーの塗りとその上の文字の色を直接使う。

- 理由: 名前は Checkbox 用でも、実際の役割はプライマリーカラーだった。ボタンと選択中で色を分けているデザインは、手元の 5 つにない
- 未決: `--ui-checked-border`。確認用の `sample.css` だけが、プライマリーカラーと違う色にしている

### 入力欄の枠の色（2027-01-02）

`--ui-input-border` は `--ui-color-border-strong` にまとめず、独立した役割の色として残す。標準値は、今と同じ薄い枠線の色（`--ui-color-border`）。hisui も薄いままにする。

- 理由: hisui で薄い枠と濃い枠を並べて比べ、あさひが薄いほうを選んだ。kohaku は濃くしているので、デザインごとに選べる必要がある。shadcn/ui も `--input` として `--border` と分けている
- 入力欄のほか、PinInput・FileUpload・Tag・Slider・Steps の線でも使っている
- hisui の薄い枠と背景のコントラスト比は、ライトが 1.26、ダークが 1.19。WCAG の目安の 3 には届かない
- 名前は `--ui-color-input` にする。shadcn/ui の `--input` と同じで、`--ui-color-border` などの役割の色とも並びがそろう

### 変数と Tailwind の分担（2027-01-02）

デザインごとの違いは `design.css` の変数で表し、アプリごとの調整は Tailwind のクラスで行う。アプリごとの調整のためには、変数を作らない。

- 理由: アプリごとに調整できるように、Tailwind を使いやすくしてある
- コンポーネント専用の変数を 73 個から 47 個に減らす[仕分け](#仕分けの案)は、まだ案。まとめて変更する前に、減らす変数の一覧をあさひに見せて了承をもらう
- 仕分けの案で削除する 16 個と `--ui-tab-indicator` は、hisui・kohaku と、手元のアプリ 4 つのどこでも使われていない。プライマリーカラーにまとめる残りの 5 個と、改名する変数は未調査
- 確認済み（Chromium。`utilities` レイヤーに置いたクラスで、開いた状態の幅を計測）: Dialog・Popover・HoverCard・Tooltip は `max-w-*`、Drawer・Toast は `w-*` で広げられる。狭くするのは、どれも `max-w-*` でできる
- 注意: Dialog・Drawer の余白を `p-*` で変えると、× の位置と、Drawer の中の打ち消しの余白は 24px のまま変わらない

### `design.css` とコンポーネントの CSS の分担（2027-01-02）

`design.css` には値を、各コンポーネントの CSS には値の使い方を書く。デザインの違いは、この 2 つで完結させることを目標にする。

- kohaku は、元の見た目と細部まで同じでなくてよい。hisui と kohaku の `adjustments.css` は、なくす方向で整理する。まとめて変更する前に、なくした状態の kohaku の画面をあさひに見せる
- 光るボタンやすりガラスのカードのような演出は、仕組みにしない。必要なデザインだけが、普通の CSS を書く

### 見た目の種類（案。あさひに確認中）

Tabs・Alert・Table の種類は、コンポーネントごとに `emphasis` で指定する。`design.css` から標準の種類を切り替える `--ui-tabs-emphasis`・`--ui-alert-emphasis`・`--ui-table-emphasis` は削除する。

- 理由: 種類は値ではなく形の選択で、コンポーネントの担当
- 影響: 標準の種類を変数で切り替えているのは、kohaku と、twitter・slack・web-app-starter の `design.css`。3 つのアプリの画面で `emphasis` を省略しているのは Alert だけで、twitter が 6、slack が 1、web-app-starter が 3 の計 10 か所。Tabs と Table は使っていない。今の見た目を保つなら、この 10 か所に `emphasis="outline"` を書く
- kohaku は、examples の Tabs 6・Alert 12・Table 9 か所で省略している。kohaku を使っているアプリは未調査
- `decisions.md` の、変数の値で種類を切り替える決定を変更することになる

## shadcn/ui との違い

「意味で名付けた色の変数を書き換えると、全体の見た目が変わる」という部分は同じ。違うのは、変数にしている範囲。

| | 変数の数 | 高さ・余白・文字の大きさ | コンポーネント専用の変数 |
|---|---|---|---|
| shadcn/ui | 32（色 31、角丸 1） | Tailwind のクラスに直接書く（`h-9` など） | Sidebar の色（8 個） |
| design-css | 172（必須 42、省略可 130） | 一部が変数、残りはコンポーネントの CSS の中で固定 | 73 |

shadcn/ui はコードを手元にコピーするので、変数で表せない部分はコードを書き換えればよい。design-css は npm から入れるので書き換えられず、代わりの手段が変数と `@layer ui.design` になる。**変数が多いこと自体は、配り方の違いによる。問題は、どんなときに増やすかの基準がはっきりしていないこと。** 今あるのは「既存のデザインと細部まで一致させるためだけの変数は足さない」（`decisions.md`）だけ。

Mantine・Radix Themes・daisyUI との比較は [css-layers-comparison.md](css-layers-comparison.md) にある。

## 今の構造

### 変数の階層

```
design.css に書く値（#2563eb、0.375rem など）
   │
   ├─ 意味で名付けた色        56（必須 36）  --ui-color-fg、--ui-color-accent-solid
   ├─ 共通の大きさ・文字・動き  40（必須  6）  --ui-radius-md、--ui-text-sm、--ui-spacing
   │        ↓ 標準値として参照（参照せず、値を直接書いたものもある）
   ├─ コンポーネント専用      73（必須  0）  --ui-button-bg、--ui-dialog-width
   ├─ 見た目の種類            3（必須  0）  --ui-tabs-emphasis
   │        ↓
   └─ コンポーネントの CSS の内部用            --_button-bg（使う側は書けない）
```

コンポーネントの CSS は、専用の変数を通らずに、上の 2 つを直接参照することも多い。「必須・省略可」は標準値の有無による区別で、役割の区別とは別のもの。

### `@layer` の順番

下にあるものほど優先される。

| 場所 | 書く人 | 内容 |
|---|---|---|
| `base` | design-css | `page.css`。Tailwind の preflight と同じレイヤー |
| `ui.defaults` | design-css | 省略できる変数の標準値 |
| `ui.base`・`ui.shared`・`ui.components` | design-css、**hisui** | 土台、共通の CSS、コンポーネントの CSS |
| `ui.design` | **hisui・kohaku、アプリ** | 変数で表せない見た目の調整（`adjustments.css` など） |
| `utilities` | アプリ | Tailwind のクラス |
| レイヤーの外 | **hisui・kohaku、アプリ** | `design.css` の変数 |

design-css の中の順番に問題は見つからなかった。問題があるのは太字の部分で、hisui のようなライブラリとアプリが、同じ場所に書く。

## 問題点

「確認済み」は、雛形の `design.css` を使い、Chromium で実際に動かした結果。

**1. 専用の変数があるコンポーネントと、ないコンポーネントがある**

- Button は 15 個、入力欄は 12 個、アイコンだけのボタンは 10 個。Card・Badge・Avatar・Tag は 0 個
- Dialog の余白は変数だが、Card の余白は固定
- 73 個のうち 17 個は、手元の 5 つのデザイン（hisui、kohaku、確認用の 3 つ）のどれも変えていない（`--ui-tooltip-width`、`--ui-button-padding-x-xs` など。追加したばかりの `--ui-drawer-width` を含む）
- 一方で、kohaku の `adjustments.css` は 30 以上のコンポーネント、約 110 のルールになった。変数を増やしても、調整はなくなっていない

**2. 名前はコンポーネント専用なのに、別のコンポーネントも使っている**

| 変数 | 名前やコメントの範囲 | ほかに使っている場所 |
|---|---|---|
| `--ui-checked-bg` | Checkbox・Radio・Switch | Progress、DatePicker、Steps、Timeline、Slider、Toggle、Tabs の線 |
| `--ui-input-border` | 入力欄の枠 | Tag、Steps の線、FileUpload、PinInput、Slider |
| `--ui-button-bg` | 標準のボタン | Pagination の現在のページ |
| `--ui-item-indicator` | 候補の一覧のチェック | Sidebar の現在のページ、TreeView |

「主な操作の色」「選択中の色」という意味の変数がないので、コンポーネントの名前が代わりをしている。hisui は、主な色を黒にするだけで 5 つの変数を書いている（`--ui-button-bg`・`-bg-hover`・`-fg` と、`--ui-checked-bg`・`-fg`）。

**3. `ui.design` で色を上書きすると、状態ごとの見た目も上書きされる（確認済み）**

- Button の `background-color` を指定すると、ホバーしても色が変わらなくなる
- Button の `color` を指定すると、処理中に隠れるはずの文字が表示され、アイコンに重なる
- 避けるには、書く側が状態を 1 つずつ除外する。確認用の totality-festival は `:not([data-loading])` を付け、kohaku は全体を `@media (forced-colors: none)` で囲んでいる

**4. ライブラリのデザインを、アプリから上書きしにくい（確認済み）**

`design.css` はレイヤーの外にある。アプリが `--ui-radius-md` を 1 つ変えるとき、`@layer` の中に書くと反映されず、hisui の CSS より前に書いても反映されない。どちらもエラーにならない。

**5. 余白の単位が 2 種類ある（確認済み）**

`--ui-spacing` のコメントは「余白はすべてこの倍数」だが、ボタン・入力欄・Dialog の余白は `rem` の直接指定になっている。`--ui-spacing` を 2 倍にすると、Card の余白は 24px から 48px になり、ボタンは 16px のまま変わらない。

**変数で表せず、`adjustments.css` に書いたもの**

| 内容 | 例 |
|---|---|
| アイコンの形 | kohaku の danger は「!」ではなく「×」。同じ絵を Alert と Toast の両方に書いている |
| 面の上のアイコンの色 | kohaku の Alert と Toast は、文字用の `-text` ではなく塗りの `-solid` |
| 専用の変数がない大きさ | Badge の文字、Avatar の標準の大きさ、Spinner の大きさ |
| 和文の位置の補正 | 0.5px から 1px 単位のずらし |
| 専用の変数がない文字の色 | hisui の Field のラベル、下線だけの入力欄のフォーカス |

## 論点

おすすめは議論のたたき台で、決定ではない。1 が決まると 2 と 3 の範囲も決まるので、この順番で進めたい。

### 論点 1: コンポーネント専用の変数を作る基準

[変数と Tailwind の分担](#変数と-tailwind-の分担2027-01-02)により、アプリごとの調整のためには作らないことが決定済み。残す条件と仕分けは、B の案で進め、変更の前に了承をもらう。

| 案 | 長所 | 短所 |
|---|---|---|
| A. 作らない。今ある 73 個も減らしていく | `design.css` が shadcn/ui 並みに短くなる | hisui は 20 個を使っているので、その分が `adjustments.css` に移り、問題 3 が増える |
| **B. 条件を満たすものだけ作る（おすすめ）** | 今の方針のまま、増える理由を説明できる | 新しいデザインで足りないものが見つかるたびに、判断が必要 |
| C. 全コンポーネントに同じ項目を用意する | どこを変えられるか予想できる | 数百個になる。「変数が増えると、決めることも増える」という `decisions.md` の方針に反する |

B の条件の案は、次の 2 つを両方満たすこと。

1. 意味で名付けた色や、共通の大きさを変えるだけでは表せない
2. 2 つ以上のデザインで、実際に値が違う

この条件で今の 73 個を分けた案は、[仕分けの案](#仕分けの案)にまとめた。

おすすめの理由は、**あとから足すのは簡単で、公開した変数を削除すると使う側が壊れる**から。迷ったら作らないほうが安全になる。

#### 仕分けの案

残す条件は「hisui か kohaku が値を変えている、または 2 つ以上のデザインが変えている」。例外として `--ui-button-radius` は、変えているのが確認用の 1 つだけでも残す。丸いボタンは、よくあるデザインのため。`-xs` から `-xl` のように組になっているものは、1 つでも条件を満たせば組ごと残す。

変数名の `--ui-` は省略している。

| 分類 | 個数 | 変数 |
|---|---|---|
| プライマリーカラーにまとめて削除 | 6 | `button-bg`・`button-bg-hover`・`button-fg`、`checked-bg`・`checked-fg`（決定済み）、`tab-indicator` |
| 役割の変数にする | 4 | `input-border` → `color-input`（決定済み）、`input-bg` → `color-input-bg`、`placeholder` → `color-placeholder`、`shadow-thumb`（名前は変えない） |
| 削除: どのデザインも変えていない | 11 | `dialog-width`・`drawer-width`・`popover-width`・`tooltip-width`・`toast-width`、`dialog-padding`、`spinner-duration`・`spinner-duration-reduced`、`tooltip-bg`・`tooltip-fg`、`check-border` |
| 削除: 確認用の `sample.css` だけが変えている | 5 | `button-border`、`checked-border`、`tab-selected-bg`・`tab-selected-fg`、`tab-indicator-width` |
| 残す: 大きさ | 26 | `button-padding-x-*`（5）、`input-padding-x-*`（4）、`icon-button-size-*`（5）、`icon-button-icon-size-*`（5）、`heading-size-*`（3）、`check-size`、`switch-width`・`switch-height`、`dialog-title-size` |
| 残す: 形・フォーカスの輪・動き | 8 | `button-radius`・`input-radius`・`check-radius`・`date-radius`、`button-border-width`、`input-ring-width`・`input-ring-offset`、`dialog-enter` |
| 残す: 色・不透明度 | 13 | `button-outline-bg`・`button-outline-border`・`button-tint-hover`・`button-ghost-fg`、`input-disabled-bg`・`input-disabled-fg`・`input-disabled-opacity`、`switch-off-bg`・`switch-thumb`、`check-bg-hover`、`dialog-description-fg`、`item-indicator`、`pagination-border` |

専用の変数は 73 個から 47 個に、全体は 172 個から 150 個に減る。削除する変数の標準値は、コンポーネントの CSS に直接書く。`--ui-drawer-width` は README で案内しているので、`className` で幅を指定する説明に書き換える。

### 論点 2: 「主な操作」と「選択中」の色

[プライマリーカラー](#プライマリーカラー2027-01-02)で決定済み。`--ui-button-*` と `--ui-checked-*` を残すかは、論点 1 で決める。

### 論点 3: 変数で表せない見た目の書き方

| 案 | 長所 | 短所 |
|---|---|---|
| A. 今のまま、プロパティを上書きする。注意点を文書に書く | 変更が要らず、何でも変えられる | 問題 3 が残る。AI が書いても見落としやすい |
| **B. 内部用の変数の一部を公開し、`ui.design` ではそれを変える（おすすめ）** | 文字の色を変えても、処理中の見た目が壊れない（確認済み） | 公開した名前は、自由に変えられなくなる |
| C. 必要なものを `design.css` の変数に足す | 書く場所が 1 つで済む | 論点 1 の基準と衝突し、変数が増え続ける |

B は Mantine と同じ考え方で、`[data-scope="button"]` に `--button-fg` のような変数を書く。ボタンの種類ごとに色が違うので、セレクタに `data-emphasis` を付ける必要はある。まず Button・Alert・Badge だけで試す。アイコンの形も、この方法なら変えられる。

### 論点 4: ライブラリの `design.css` を置く `@layer`

| 案 | 長所 | 短所 |
|---|---|---|
| A. 今のまま、レイヤーの外 | 変更が要らない | 問題 4 が残る |
| **B. hisui と kohaku だけ、`ui.design` に入れて読み込む（おすすめ）** | アプリは、どの順番で書いても上書きできる（確認済み） | プロダクトに直接書く場合と、置き場所が変わる |
| C. 変数専用のレイヤーを足す | 役割がはっきり分かれる | レイヤーが増える。B でも同じ結果になる |

B の変更は、hisui と kohaku の `styles.css` を `@import "./design.css" layer(ui.design);` にする 1 行ずつ。design-css は変更しない。

### 論点 5: 余白の単位

| 案 | 長所 | 短所 |
|---|---|---|
| A. 今のまま、コメントだけを修正する | 変更が要らない | 全体の密度を 1 か所で変えられない |
| **B. ボタン・入力欄・Dialog の標準値を `--ui-spacing` の倍数にする（おすすめ）** | コメントのとおりになる。標準の見た目は変わらない | `--ui-spacing` を変えたアプリだけ、見た目が変わる |
| C. 余白を `xs` から `xl` までの変数にする | 値をデザインごとに選べる | 199 か所以上の置き換えが必要 |

5 つのデザインはどれも `--ui-spacing` を変えていないので、急がない。

### 論点にしない細かい点

論点が決まったあとに、一括で修正するかを聞く。

- `-fg` は、`--ui-color-accent-fg` では淡い背景の上の文字、`--ui-button-fg` では塗りの上の文字を指す
- `--ui-tooltip-width` は最大の幅、`--ui-toast-width` は実際の幅
- `--ui-tab-*` と `--ui-tabs-emphasis`、`--ui-date-radius` と `date-picker` で、名前がそろっていない
- 必須の `--ui-color-fg-subtle` を使っているのは DatePicker だけ
- 画面の一部だけで `--ui-color-accent-solid` を変えるとき、囲む要素に `data-theme` がないと、`tone="accent"` のボタンだけが変わり、標準のボタンは変わらない（確認済み）。文書に書かれていない

## 前の決定のうち、見直す可能性があるもの

| 決定 | 関係する論点 |
|---|---|
| **CSS の線引き**（2026-12-30）: 絶対に必要なものは `design.css` の変数、細かいこだわりはコンポーネントごとの CSS | 1 と 3。省略可の専用変数 73 個は、どちらにも当てはまらない |
| **使い方**（2026-12-30）: 複数のプロダクトで使うときは、`design.css` をパッケージに入れる | 4。方針は変えず、読み込み方だけを変える |

「依存の向き」と、`decisions.md` の「見た目の種類を増やす基準」は、変える必要がない。

## 追加した 21 コンポーネントの結果

論点 1 が決まるまで専用の変数を足さずに進め、**1 つも足さずに 21 個を作れた**。変数の数は 172 のまま変わっていない。論点 1 の案 B の条件で、足りなくなりにくいことの裏付けになる。ただし、hisui や kohaku のデザインで見た目を合わせる作業は、まだしていない。
