# パッケージの分け方

design-css を 5 つのパッケージに分けた形と、その理由。公開の手順とバージョンの決め方は [release.md](release.md) にある。

## パッケージの一覧

| パッケージ | 内容 | `dependencies` | `peerDependencies` |
|---|---|---|---|
| `@design-css/react` | React のコンポーネントと hooks | `@design-css/core`、`@zag-js/react` など、`@internationalized/date` | `react`、`react-dom`、`@design-css/styles` |
| `@design-css/hono` | Hono JSX のコンポーネントと hooks | `@design-css/core`、`zag-hono-jsx`、`@zag-js/select` など、`@internationalized/date` | `hono`、`@design-css/styles` |
| `@design-css/styles` | コンポーネントの CSS、`design.css` の雛形 | なし | なし |
| `@design-css/core` | React にも Hono にも依存しない処理。アプリには書かない | `@zag-js/store`、`@zag-js/toast` | なし |
| `zag-hono-jsx` | Zag.js と Hono JSX をつなぐ処理。アプリには書かない | `@zag-js/*` | `hono` |

アプリに書くのは、React なら `@design-css/react` と `@design-css/styles`（と `react`・`react-dom`）、Hono なら `@design-css/hono` と `@design-css/styles`（と `hono`）。

`@zag-js/collection` と `@zag-js/types` は、コードでは読み込まないが、公開する型定義に名前が現れるので `dependencies` に書いている。

## 共通の処理の置き場所

`@design-css/core` に置き、`react` と `hono` の `dependencies` に入れる。

| 案 | 長所 | 短所 |
|---|---|---|
| **core に分ける（採用）** | 修正が 1 か所で済む。開いている Dialog の順番などを変数で持つ処理が、1 つだけ入る | 公開するパッケージが 1 つ増える |
| `react` と `hono` のそれぞれにコピーを入れる | パッケージが増えない | 同じ内容を 2 回配る。両方を使うページで、Esc で閉じる順番などを共有できない |
| `styles` に入れる | パッケージが増えない | CSS だけを使うアプリにも JavaScript が入る |

入口は 2 つ。`@design-css/core/functions` は公開する関数、`@design-css/core/internal` は `react` と `hono` だけが使うもので、予告なく変える。このため、`react` と `hono` は、同じバージョンの `core` だけを使う指定にする。

`internal` をそのまま公開し直すと、中身がすべて使う側に見える。コンポーネントから公開するものは、`export { 名前 } from "@design-css/core/internal"` のように名前を書く。

## functions の読み込み元

React 版は `@design-css/react/functions`、Hono 版は `@design-css/hono/functions`。どちらにも、本体（`focusFirstInvalid` など）と hooks（`useCopy` など）が、同じ 16 個の名前で入る。コンポーネントの入口（`@design-css/react`）からは読み込めない。

React も Hono も使わないアプリ（Astro など）は、`@design-css/core/functions` から読み込む。

## Zag.js のアダプター

Zag.js の状態の管理をコンポーネントにつなぐ処理は、React では公式の `@zag-js/react`、Hono では [`zag-hono-jsx`](zag-hono-jsx.md) を使い、それぞれの `dependencies` に入れる。

Zag.js を使うコンポーネントは、Combobox・DatePicker・Menu・Select・Splitter・Toaster・TreeView。`@zag-js/*` は、すべて同じバージョンにそろえる。

- **パッケージを React 用と Hono 用に分けた理由**: 1 つのパッケージで `@zag-js/react` に依存すると、Hono だけのアプリにも React がインストールされる
- **`@zag-js/*` を `peerDependencies` にしない理由**: Zag.js は内側の仕組みで、使う側の書き方には現れない。`peerDependencies` にすると、アプリごとに Zag.js のパッケージを 1 つずつ書き、バージョンをそろえることになる
- **`@zag-js/react` のコードを取り込まない理由**: 500 行ほどあり、描画の順番や StrictMode に関わる不具合の修正が続いている。更新のたびに写し直すより、公式のパッケージを使うほうが確実

アプリでも Zag.js や Ark UI を使う場合は、バージョンをそろえる必要がある。Zag.js は重なった一覧の順番をパッケージの中の変数で管理するので、2 つ入ると、Esc や外側のクリックで閉じる一覧を間違えるおそれがある。

## npm に公開するファイル

JavaScript と型定義にビルドして公開する（`pnpm build:packages`）。TypeScript のソースのまま公開すると、使う側の `tsconfig.json` の設定によってはパッケージの中で型エラーになり、Node.js で直接読み込むこともできない。

- `tsc` で 1 ファイルずつ変換する。まとめないので、`"use client"` が残り、使わないコンポーネントはアプリのビルドで除かれる
- `exports` は、このリポジトリの中では `src`、公開するファイルでは `dist` を指す（`publishConfig`）。開発中のビルドは不要
- CSS はビルドしない
- 推論した型に、依存に書いていないパッケージの型が含まれると、`pnpm build:packages` が失敗する（`pnpm typecheck` では見つからない）。戻り値の型を書くか、依存に足す

## Hono 版の生成

`pnpm build:hono` が、`packages/react/src` から `packages/hono/src/generated/` を作る。

- `@design-css/core/*` の読み込みは、書き換えずに残す
- React に依存しないファイルが `packages/react` にあれば、エラーにして `core` に移すよう知らせる
- `packages/hono/src/` に同じ場所のファイルがあれば、変換せずにそれを使う（`lib/state.ts` など）
- 生成したファイルもコミットする。`pnpm check:hono` で、今の React 版と合っているかを確認する

React 版を書くときは、次の 3 つを守る。変換のときには見つからず、`pnpm test` で初めてわかる。

- 描画中の `setState` は、変えたあとの値で描画する
- イベントの登録は `useLayoutEffect` で行う
- フォームなど、親の要素に描画のたびに登録し直す場合は、`capture` で受け取る

## バージョン

5 つのパッケージを、いつも同じバージョンで公開する。コンポーネントの HTML と CSS は対になっているので、`@design-css/styles` も同じバージョンだけを使う指定にした。アプリでは `react`（または `hono`）と `styles` を一緒に上げる。

## デザインの CSS

雛形は `@design-css/styles/design.template.css` として公開する。`designs/` の `hisui.css`・`kohaku.css`・`sample.css` は、確認画面とチェックだけで使い、公開するパッケージには入れない。

## 公開前の動作確認

`examples/` の 2 つのアプリは、`pnpm build:packages --pack` で作った `.tgz` を入れて動かす。`file:` や `link:` でフォルダを読み込むと、npm から入れたときと違う状態になるため。アプリの `pnpm-workspace.yaml` の `overrides` は、npm に公開すると不要になる。
