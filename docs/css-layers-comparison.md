# CSS の設計の比較（議論用）

[css-layers.md](css-layers.md) の補足。2027-01-02 に、各リポジトリのソースと公式ドキュメントで確認した。リンクは、確認したコミットに固定している。

## 一覧

| | shadcn/ui | Mantine | Radix Themes | daisyUI | design-css |
|---|---|---|---|---|---|
| 配り方 | コードをコピー | npm | npm | npm（Tailwind のプラグイン） | npm |
| デザインを書く場所 | CSS 変数 | JavaScript の `theme` | props（`accentColor`、`radius` など）と CSS 変数 | CSS 変数 | CSS 変数 |
| 利用者が書く変数 | 32 | `theme` から生成 | 用意された段階から選ぶ | 28 | 172（必須 42） |
| 「主な色」の変数 | `--primary` | `--mantine-primary-color-*` | アクセントと同じ | `--color-primary` | なし |
| 高さと余白 | Tailwind のクラス | コンポーネントの変数 | `--space-1`〜`9` | `--size-field` の倍数と、固定の値 | 変数と固定が混在 |
| コンポーネント専用の変数 | Sidebar の色（8 個） | 要素に付ける（`--button-bg` など）。公開 | 主に要素に付ける（`--card-padding` など）。影や重ね方など 35 個はテーマのルートに書く | 要素に付ける（`--btn-bg` など） | `:root` に 73。要素に付けるものは非公開 |
| `@layer` | Tailwind のクラスなので `utilities` | 任意。`styles.layer.css` を選ぶと `mantine` に入る | 使わない | `daisyui.l1.l2.l3` の入れ子 | `ui` の中に 5 つ |

## ライブラリごとの要点

### shadcn/ui

- 変数は、背景と文字の組（`primary` と `primary-foreground`）を基本にしている。`--primary` の用途は「Default `Button`, selected states, badges, and active accents」で、ボタンと選択中を 1 つの変数で表す（[theming.mdx](https://github.com/shadcn-ui/ui/blob/9e3d25c63d68a5ea920675164d574a1a7b495029/apps/v4/content/docs/%28root%29/theming.mdx)）
- 見た目の違いは 8 種類のスタイル（vega、nova、lyra、maia、mira、luma、sera、rhea）で表す。高さは変数ではなく、`.cn-button-size-default` の `h-9` のようなクラスで決まる（[style-vega.css](https://github.com/shadcn-ui/ui/blob/9e3d25c63d68a5ea920675164d574a1a7b495029/apps/v4/registry/styles/style-vega.css)）
- 角丸は `--radius` の 1 つだけで、`sm` から `4xl` までを倍率で計算する

### Mantine

- コンポーネントの変数は `:root` ではなく、コンポーネントの要素に付く。Button は `--button-height`、`--button-bg`、`--button-hover` など 10 個で、型として公開している（[Button.tsx](https://github.com/mantinedev/mantine/blob/9c1cdf60622a27f69e591c21a511682977e32490/packages/@mantine/core/src/components/Button/Button.tsx)）
- CSS では `var(--button-bg, var(--mantine-primary-color-filled))` のように、なければ意味の色を使う（[Button.module.css](https://github.com/mantinedev/mantine/blob/9c1cdf60622a27f69e591c21a511682977e32490/packages/@mantine/core/src/components/Button/Button.module.css)）。論点 3 の案 B に近い
- レイヤーありとなしの 2 種類の CSS を配る。レイヤーありを選ぶと、読み込む順番に関係なくアプリの CSS が優先される（[mantine-styles.mdx](https://github.com/mantinedev/mantine/blob/9c1cdf60622a27f69e591c21a511682977e32490/apps/mantine.dev/src/pages/styles/mantine-styles.mdx)）。論点 4 の案 B と同じ考え方

### Radix Themes

- 「比較的閉じたコンポーネント」と説明し、多くを上書きしたくなったら、変数で実現できないかを調べるか、自分のコンポーネントを作ることをすすめている（[styling.mdx](https://github.com/radix-ui/website/blob/6d092088a8569245ea49725f1ddb49caecb15459/data/themes/docs/overview/styling.mdx)）
- 余白と角丸は `--scaling` を掛けて計算するので、密度を 1 か所で変えられる（[space.css](https://github.com/radix-ui/themes/blob/1faff10ac26ae17f09944d418c6949b93fc6b566/packages/radix-ui-themes/src/styles/tokens/space.css)）。論点 5 に関係する
- Card の余白は、大きさの指定ごとに `--card-padding` を `--space-*` から選ぶ（[card.css](https://github.com/radix-ui/themes/blob/1faff10ac26ae17f09944d418c6949b93fc6b566/packages/radix-ui-themes/src/components/card.css)）

### daisyUI

- テーマは 28 個の変数だけ。角丸は部品の名前ではなく、`selector`（Checkbox など）・`field`（ボタン・入力欄）・`box`（カードなど）の 3 つの役割で分ける（[light.css](https://github.com/saadeghi/daisyui/blob/6b542047b900ec4c5a864c8397afc7486883b8be/packages/daisyui/src/themes/light.css)）
- ホバーや押している状態では、プロパティではなく `--btn-bg` などの変数を変える。標準の見た目を `l1.l2.l3`、状態を `l1` に置き、入れ子の浅いほうが優先される性質を使っている（[button.css](https://github.com/saadeghi/daisyui/blob/6b542047b900ec4c5a864c8397afc7486883b8be/packages/daisyui/src/components/button.css)）

## 比較からわかること

- ボタンの余白や背景のような、コンポーネント専用の変数を `:root` に 73 個並べているのは、5 つの中で design-css だけ。Mantine・Radix Themes・daisyUI は、主にコンポーネントの要素に付けている
- 「主な色」の変数がないのも design-css だけ。Radix Themes は、アクセントがその役割を兼ねる
- `design.css` の 1 枚で高さや影まで決められる点は、shadcn/ui にない。この点では daisyUI に近い
