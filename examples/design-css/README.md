# design-css

`@design-css/react` と `@design-css/styles` を入れた React のアプリで、CSS だけでコンポーネントにデザインが反映される例。
同じ画面を 2 つのデザインで切り替えて表示する。画面のコードは、どのデザインでも同じ。
同じ画面の Hono 版は [design-css-hono](../design-css-hono/README.md) にある。

```bash
pnpm build:packages --pack   # リポジトリのルートで実行する。npm に公開するのと同じファイルを作る
pnpm install
pnpm dev
```

`pnpm-workspace.yaml` は、公開前のファイルを使うためのもの。npm に公開すると不要になる。

| URL | 内容 |
|---|---|
| http://localhost:5392/?design=paws-and-paths | Paws & Paths。明るい背景、大きい角丸、柔らかい影 |
| http://localhost:5392/?design=totality-festival | Totality Festival。暗い背景、金色とシアン、半透明の面 |

`&parts=off` を付けると、`design.css` だけを読み込む。画面の上部でも切り替えられる。

## CSS の分け方

デザインごとに `designs/` の下にフォルダを作る。

| ファイル | 必須 | 内容 |
|---|---|---|
| `design.css` | 必須 | コンポーネント全般に共通する `--ui-*` の値だけを書く。これだけで、すべてのコンポーネントを使える |
| `button.css`、`input.css` など | 任意 | `--ui-button-radius` のような特定のコンポーネントの値と、値で表せない見た目を書く。1 ファイルに 1 コンポーネント |
| `page.css` | 任意 | ページの背景など、コンポーネントではないものの見た目を書く |

`design.css` 以外は、`@layer ui.design { … }` の中に書く。コンポーネントの標準の CSS より優先され、使う側の `className`（Tailwind のクラス）はさらに優先される。
セレクタには `data-scope`・`data-part`・`data-variant` などの公開している属性を使う。`--_` で始まる変数は、コンポーネントの内部のものなので使わない。

デザインが 1 つのプロダクトでは、`src/app.css` で読み込む。

```css
@import "@design-css/styles/styles.css";
@import "tailwindcss";
@import "./design/design.css";
@import "./design/button.css";
@import "./design/input.css";
@import "@design-css/styles/page.css";
@import "@design-css/styles/tailwind.css";
```

## コンポーネントごとの CSS で足した見た目

| デザイン | ファイル | 内容 |
|---|---|---|
| Paws & Paths | `button.css` | 角丸と左右の余白、ホバーの背景と文字の色の組、浮き上がりと影 |
| | `input.css` | 16px の文字 |
| | `dialog.css` | 見出しの文字の大きさ |
| Totality Festival | `button.css` | Space Grotesk と字間、左右の余白、outline のシアンの枠と文字、ホバーの光 |
| | `input.css` | 16px の文字 |
| | `field.css` | ラベルの Space Grotesk と字間 |
| | `card.css`、`dialog.css` | 半透明の面と背面のぼかし、見出しの Space Grotesk |
| | `checkbox.css`、`switch.css` | Checkbox の角丸、Switch の背景とつまみの色 |
| | `page.css` | 背景のグラデーション、見出しの Space Grotesk |

3 つ目の色（tertiary）の Badge は、どちらのデザインでも反映していない。

## 画面のコード

| ファイル | 内容 |
|---|---|
| `src/app.css` | `@design-css/styles` の CSS と、書体のファイルの読み込み |
| `src/design.ts`、`src/app.tsx` | デザインの切り替え。見比べるためのもので、プロダクトには要らない |
| `src/offices.tsx`、`src/edit-dialog.tsx`、`src/delete-dialog.tsx` | 画面。コンポーネントは `@design-css/react` から直接読み込む |

## 出典

`designs/*/DESIGN.md` は、[google-labs-code/design.md](https://github.com/google-labs-code/design.md) の `examples/paws-and-paths/DESIGN.md` と `examples/totality-festival/DESIGN.md` のコピー。ライセンスは Apache License 2.0（[designs/LICENSE](designs/LICENSE)）。同じフォルダの CSS は、これを元に作成した。
