# @design-css/styles

design-css のコンポーネントの CSS と、`design.css` の雛形。[`@design-css/react`](https://www.npmjs.com/package/@design-css/react) か [`@design-css/hono`](https://www.npmjs.com/package/@design-css/hono) と一緒に使う。

## インストール

```bash
npm install @design-css/react @design-css/styles   # React
npm install @design-css/hono @design-css/styles    # Hono JSX
```

`@design-css/react`（または `@design-css/hono`）と同じバージョンにする。

## 使い方

1. 雛形をコピーし、値を書き換える

   ```bash
   cp node_modules/@design-css/styles/design.template.css src/design.css
   ```

2. アプリの CSS で読み込む

   ```css
   @import "@design-css/styles/styles.css"; /* コンポーネント。最初に書く */
   @import "tailwindcss"; /* Tailwind CSS を使う場合 */
   @import "./design.css"; /* デザイン */
   @import "@design-css/styles/page.css"; /* 省略可 */
   @import "@design-css/styles/tailwind.css"; /* 省略可 */
   ```

`styles.css` を Tailwind CSS より後に読み込むと、`className` に書いたクラスでコンポーネントの見た目を上書きできなくなる。

| ファイル | 内容 |
|---|---|
| `styles.css` | すべてのコンポーネントの CSS と、省略した項目の標準値 |
| `base.css`、`button.css` など | `styles.css` を分けたもの。[CSS を減らす場合](#css-を減らす場合)を参照 |
| `design.template.css` | `design.css` の雛形 |
| `page.css` | `body` の背景・文字の色・書体・行間と、アプリで書いたリンクやボタンのフォーカスの枠 |
| `tailwind.css` | `text-fg-muted`・`bg-surface`・`rounded-md` など、`design.css` の値を Tailwind CSS のクラスで使うための設定。Tailwind CSS 4 が必要 |

### CSS を減らす場合

基本は `styles.css` の 1 行でよい。使うコンポーネントが少なく、CSS を減らしたい場合だけ、`styles.css` の代わりに `base.css` と、使うコンポーネントの CSS を読み込む。

```css
@import "@design-css/styles/base.css"; /* 必須。最初に書く */
@import "@design-css/styles/button.css";
@import "@design-css/styles/dialog.css";
@import "tailwindcss"; /* ここから下は styles.css の場合と同じ */
@import "./design.css";
```

- ファイル名は[コンポーネント](#コンポーネント)の一覧にある。一緒に必要な CSS も入っているので、`dialog.css` を読み込めば、Dialog の中の × ボタンも表示できる
- ほかのライブラリの入力欄に `data-scope="input"` を付けて、Input と同じ見た目にする場合は、`input.css` も読み込む
- コンポーネントの CSS は、どの順番で書いても、重複して読み込んでも、見た目は変わらない
- `base.css` がないと、大きさや枠がなくなり、画面の上端に「@design-css/styles/base.css が読み込まれていません」と表示される
- ページごとに分ける場合は、`import "@design-css/styles/button.css"` のように JavaScript からも読み込める。Vite では、共通の CSS が重複するので、1 つの CSS ファイルに `@import` を並べるほうが小さくなる
- 10 個使う場合で、gzip 後の大きさは 22 KB から 10 KB ほどになる。大半のコンポーネントを使う場合は、小さくならないので `styles.css` を使う

## design.css の書き方

`--ui-` で始まる変数に値を書く。セレクタは雛形のままにし、値だけを変える。

```css
:root,
[data-theme] {
  --ui-color-primary-solid: #0f766e; /* プライマリーカラー。塗りのボタン、選択中の Checkbox など */
  --ui-color-primary-solid-fg: #ffffff; /* その上の文字 */
  --ui-font-sans: "Noto Sans JP", sans-serif;
  --ui-radius-md: 0.5rem; /* ボタン・入力欄・メニューの角丸 */
  /* ほかの項目は雛形を参照 */
}
```

- 雛形にある 42 項目は必須。色・書体・角丸・影を指定する
- 省略できる項目が 58 ある。文字の大きさ、ボタンや入力欄の高さ、ホバーの色など。名前と標準値は、このパッケージの `defaults.css` にある
- `design.css` に書くのは、コンポーネント全般に共通する値だけ。ボタンの左右の余白のように、特定のコンポーネントの値は、[コンポーネントごとの CSS](#コンポーネントごとの見た目の変更) に書く
- 角丸を 0 にする場合も、`0px` のように単位を付ける。内側の角丸を、外側の角丸から余白を引いて計算するため
- ほかに、次の 3 つも指定できる

  | 名前 | 標準値 | 内容 |
  |---|---|---|
  | `--ui-toast-offset-bottom` | `1rem` | 通知の、画面の下端からの距離。`:root` に書く |
  | `--ui-description-list-term-width` | `128px`（`--ui-spacing` の 32 倍） | `DescriptionList` の項目名の列の幅。一覧ごとに `style` でも指定できる |
  | `--ui-field-optional-text` | `"任意"` | `Field.Label` に `optional` を付けたときに表示する文字。引用符で囲む |

- ダークモードの値は `[data-theme="dark"]` に書く。`<html data-theme="dark">` のように指定すると切り替わる。画面の一部だけに指定することもできる
- 書体のファイルは読み込まない。アプリで読み込む

## コンポーネントごとの見た目の変更

標準と違うところだけを、`button.css` のようなコンポーネントごとのファイルに書き、`design.css` の次に読み込む。`@layer ui.design` の中に書く。

値を変えるだけで済むものには、変数を用意している。色や枠線を直接上書きすると、ホバーや処理中の見た目も変わってしまうことがあるので、変数があれば変数を使う。

```css
@layer ui.design {
  :root,
  [data-theme] {
    --ui-button-padding-x-md: 1.25rem;
  }
}
```

| ファイル | 変数 |
|---|---|
| `button.css` | `--ui-button-radius`、`--ui-button-padding-x-xs`・`--ui-button-padding-x-sm`・`--ui-button-padding-x-md`・`--ui-button-padding-x-lg`・`--ui-button-padding-x-xl`、`--ui-button-border-width`、`--ui-button-outline-bg`、`--ui-button-outline-border`、`--ui-button-tint-hover`、`--ui-button-ghost-fg` |
| `button.css`（アイコンだけのボタン） | `--ui-icon-button-size-xs`・`--ui-icon-button-size-sm`・`--ui-icon-button-size-md`・`--ui-icon-button-size-lg`・`--ui-icon-button-size-xl`、`--ui-icon-button-icon-size-xs`・`--ui-icon-button-icon-size-sm`・`--ui-icon-button-icon-size-md`・`--ui-icon-button-icon-size-lg`・`--ui-icon-button-icon-size-xl` |
| `input.css`（すべての入力欄） | `--ui-input-radius`、`--ui-input-padding-x-xs`・`--ui-input-padding-x-sm`・`--ui-input-padding-x-md`・`--ui-input-padding-x-lg`、`--ui-input-ring-offset`、`--ui-input-disabled-bg`・`--ui-input-disabled-fg`・`--ui-input-disabled-opacity` |
| `checkbox.css`（大きさとホバーは Radio も同じ） | `--ui-check-radius`、`--ui-check-size`、`--ui-check-bg-hover` |
| `switch.css` | `--ui-switch-width`、`--ui-switch-height`、`--ui-switch-off-bg`、`--ui-switch-thumb` |
| `dialog.css`（見出しと説明は Drawer も同じ） | `--ui-dialog-title-size`、`--ui-dialog-description-fg`、`--ui-dialog-enter` |
| `heading.css` | `--ui-heading-size-sm`・`--ui-heading-size-md`・`--ui-heading-size-lg` |
| `date-picker.css` | `--ui-date-radius` |
| `pagination.css` | `--ui-pagination-border` |

標準値は、このパッケージの `components/` の CSS の先頭にある。変数で表せない見た目は、プロパティを書いて変える。

```css
@layer ui.design {
  [data-scope="button"][data-part="root"] {
    letter-spacing: 0.1em;
  }
  [data-scope="button"][data-part="root"][data-variant="outline"]:hover {
    box-shadow: 0 0 24px rgb(0 227 253 / 0.35);
  }
}
```

- コンポーネントの標準の CSS より優先され、`className` に書いた Tailwind CSS のクラスはさらに優先される
- セレクタには `data-scope`・`data-part`・`data-variant` などの属性を使う
- 選択中の項目や処理中のボタンなどの色を上書きする場合は、`@media not (forced-colors: active) { … }` で囲む。囲まないと、ハイコントラスト表示で文字が読めなくなることがある
- `--_` で始まる変数は内部用で、予告なく変わる。`--ui-dialog-scrollbar-width`・`--ui-table-viewport-width`・`--ui-table-pin-2`・`--ui-table-pin-3` も、コンポーネントが値を入れる内部用なので、書き換えない

## コンポーネント

`data-scope` の値と、コンポーネントごとの CSS のファイル名（`button` なら `button.css`）。違うのは次の 2 つだけ。

- `Breadcrumbs`: `data-scope` は `breadcrumb`、ファイル名は `breadcrumbs.css`
- `IconButton`: `data-scope` は `button`、ファイル名は `icon-button.css`

`accordion`、`actions`、`affix`、`alert`、`app-shell`、`avatar`、`badge`、`breadcrumbs`、`button`、`card`、`checkbox`、`clipboard`、`collapsible`、`combobox`、`command`、`date-picker`、`description-list`、`dialog`、`drawer`、`empty`、`field`、`fieldset`、`file-upload`、`heading`、`hover-card`、`icon`、`icon-button`、`input`、`kbd`、`link`、`menu`、`number-input`、`pagination`、`password-input`、`pin-input`、`popover`、`progress`、`radio-group`、`segment-group`、`select`、`separator`、`sidebar`、`skeleton`、`slider`、`spinner`、`splitter`、`steps`、`switch`、`table`、`tabs`、`tag`、`tags-input`、`textarea`、`time-input`、`timeline`、`toast`、`toggle`、`toggle-group`、`tooltip`、`tree-view`、`visually-hidden`

## 対応ブラウザ

| 機能 | Chrome・Edge | Safari | Firefox | 未対応の場合 |
|---|---|---|---|---|
| Tabs の `plain`（下線の形） | 111 | 18 | 151 | 標準の種類で表示する |
| Tabs の選択中の印のアニメーション | 131 | 26 | 147 | アニメーションなしで表示する |

## ライセンス

MIT。アイコンの形は [Lucide](https://lucide.dev) のもので、ISC License と MIT License（[THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES)）。
