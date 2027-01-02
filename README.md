# design-css

`design.css` を 1 枚書くと、デザインが反映される UI コンポーネント。React と Hono JSX で使える。

ボタン・入力欄・ダイアログ・表・日付の選択など、業務アプリで使う 61 個のコンポーネントがある。動作とマークアップは共通で、色・書体・角丸・影などの見た目は、CSS 変数を書いた `design.css` だけで決まる。デザインを変えても、画面のコードは変えなくてよい。

- キーボード操作、フォーカスの管理、読み上げソフトへの対応は、コンポーネントに含まれている
- 必須の変数は 42 個。文字の大きさや余白など、ほかの 130 個は省略できる
- ダークモードは、`[data-theme="dark"]` に値を書くと切り替えられる
- Tailwind CSS と一緒に使える。使わなくてもよい

1.0.0 までは、使い方が変わることがある。

## 使い方

React の場合。Hono JSX では [`@design-css/hono`](packages/hono/README.md) を使う。

```bash
npm install @design-css/react @design-css/styles react react-dom
cp node_modules/@design-css/styles/design.template.css src/design.css
```

```css
/* src/app.css */
@import "@design-css/styles/styles.css";
@import "./design.css";
@import "@design-css/styles/page.css";
```

```tsx
import { Button, Field } from "@design-css/react";
import "./app.css";

export function App() {
  return (
    <>
      <Field.Root required>
        <Field.Label>拠点名</Field.Label>
        <Field.Input name="name" />
      </Field.Root>
      <Button>保存</Button>
    </>
  );
}
```

コピーした `design.css` は、そのままでも表示できる。値を書き換えると見た目が変わる。1 つの画面を 2 つのデザインで表示する例が [examples/design-css](examples/design-css/README.md) にある。

## パッケージ

| パッケージ | 内容 |
|---|---|
| [`@design-css/react`](packages/react/README.md) | React のコンポーネントと hooks |
| [`@design-css/hono`](packages/hono/README.md) | Hono JSX のコンポーネントと hooks。状態は signal で扱う |
| [`@design-css/styles`](packages/styles/README.md) | コンポーネントの CSS と、`design.css` の雛形。書き方の説明もここにある |
| [`@design-css/core`](packages/core/README.md) | 上の 2 つが共通で使う処理。直接インストールしなくてよい |
| [`zag-hono-jsx`](packages/zag-hono-jsx/README.md) | Zag.js を Hono JSX で使うためのアダプター。単独でも使える |

Select・Menu・Combobox・Toaster と、DatePicker のカレンダーの動作には [Zag.js](https://zagjs.com) を使っている。

## ドキュメント

| 文書 | 内容 |
|---|---|
| [使い方の詳細](docs/guide.md) | 短い書き方、日付・金額・ファイルの入力、エラーの表示、見た目の種類など |
| [関数の使い方](docs/functions-usage.md) | コピー、二重送信の防止、キーボードショートカットなど、コンポーネントを使わなくても使える関数 |
| [制限と未確認の内容](docs/limitations.md) | 対応ブラウザ、既知の不具合、実機などで確認していないこと |
| [設計の決定事項](docs/decisions.md) | コンポーネントごとの動作と配置、その理由 |
| [パッケージの分け方](docs/packages.md) | 5 つのパッケージの構成と依存、Hono 版の生成 |
| [zag-hono-jsx の設計](docs/zag-hono-jsx.md) | Zag.js と Hono JSX をつなぐ処理 |
| [テストの書き方](docs/testing.md) | 環境の選び方、見本の共有、書くときの規則 |
| [npm への公開手順](docs/release.md) | バージョンの決め方と手順 |

## 開発

Node.js 22.22.2 以上（24 系は 24.15 以上）と pnpm が必要。

```bash
pnpm install
pnpm exec playwright install   # ブラウザを使うテストを実行する場合
pnpm dev                       # 確認画面（React）
pnpm dev:hono                  # 確認画面（Hono JSX）
```

確認画面の上部で、表示する画面・デザイン・テーマを切り替える。`?page=invoices&design=sample&theme=dark` のように URL でも指定できる。

### リポジトリの構成

| 場所 | 内容 |
|---|---|
| `packages/react/` | `@design-css/react`。React のコンポーネントと hooks |
| `packages/hono/` | `@design-css/hono`。`src/generated/` は、React 版から生成する |
| `packages/core/` | `@design-css/core`。React にも Hono にも依存しない処理 |
| `packages/zag-hono-jsx/` | Zag.js を Hono JSX で使うためのアダプター |
| `packages/styles/` | `@design-css/styles`。`design.template.css` が `design.css` の雛形、`defaults.css` が省略できる変数の標準値、`components/` がコンポーネントの CSS |
| `designs/` | 確認画面とテストで使うデザイン。[hisui](https://github.com/ashunar0/hisui) と [kohaku](https://github.com/ashunar0/kohaku-ui) の色や角丸を写したものと、角丸も影もない見本 |
| `demo/` | 確認画面 |
| `examples/` | パッケージをインストールして使うアプリの例 |
| `tests/` | テスト |
| `scripts/` | ビルド、チェック、確認画面の撮影 |

### 規則

- React 版を修正したら、`pnpm build:hono` で Hono 版を作り直し、一緒にコミットする。コンポーネントを追加する場合は、`packages/hono/src/index.ts` に 1 行足してから実行する
- React に依存しない処理は `packages/core` に置く。`packages/react` に置くと、`pnpm build:hono` がエラーにする
- コンポーネント全般に共通する値は、`design.template.css` と `defaults.css` の変数にする。特定のコンポーネントの値は、そのコンポーネントの CSS に書く。デザインごとに変えるものは、CSS の先頭の `:root, [data-theme]` で変数として定義する
- コンポーネントの CSS に、色や角丸などの値を直接書かない。`--ui-*` を参照する。余白と幅は `--ui-spacing` の倍数で書く
- デザインの `design.css`（`designs/hisui/design.css` など）には、共通の変数の値だけを書く。セレクタは雛形のままにし、省略できる変数は、標準と違うものだけを書く。コンポーネントごとの違いは、同じフォルダの `button.css` などに書く
- レイヤーの順番は `packages/styles/styles.css` だけで宣言する
- コンポーネントや、その CSS の `data-scope` を変えたら、`pnpm build:entries` で `packages/styles/entries/`（コンポーネントごとに読み込む CSS）を作り直し、一緒にコミットする
- 違うファイルから、同じ要素の同じプロパティを、同じ詳細度で決めない。コンポーネントごとの CSS を読み込む順番で、見た目が変わる。`pnpm check:entries` で見つける
- 見た目の種類の名前は `packages/core/src/emphasis.ts` だけに書く。コンポーネントの CSS に書いた名前が間違っていても、ブラウザはエラーにしない。`pnpm check:css` で見つける
- コントラスト比も `pnpm check:css` で確認する。Alert・Toast・Timeline のアイコンと、塗りの Button・Badge の文字が、背景に対して 3 以上かを、デザインごとに計算する

### チェックとテスト

コミットの前に `pnpm check` を実行する。型、oxlint、整形（oxfmt）、CSS の規則、コンポーネントごとの CSS の漏れ、Hono 版の一致、依存の書き忘れ、パッケージの README にある名前を、数秒で確認する。整形は `pnpm fmt` で修正する。Markdown と、生成した Hono 版は整形しない。

oxlint の指摘を外す場合は、`oxlint-disable-next-line 規則 -- 理由` と書く。JSX の子の位置では `{/* */}` に書く。`//` で書くと、画面に文字として表示される。

テストは Vitest で書く。

| コマンド | 内容 | 実行するとき |
|---|---|---|
| `pnpm test:changed` | 変更に関係するテストだけを、Chromium で実行する | 作業中、コミットの前 |
| `pnpm test` | すべてのテストを、Chromium・Firefox・WebKit で実行する | 公開の前 |
| `pnpm check:install` | 公開するファイルを npm・yarn・bun・pnpm でインストールし、README の例をビルドできること。先に `pnpm build:packages --pack` を実行する | 公開の前 |
| `pnpm shoot` | 確認画面をコンポーネントごとに撮影し、変更前の画像と比べる。使い方は[見た目の確認](#見た目の確認) | CSS を変えたとき、公開の前 |

- `pnpm test:changed` は、コミットしていない変更だけを対象にする。コミットした分も含める場合は、`pnpm test:changed main` のように比べる相手を指定する
- 1 つのコンポーネントだけを実行する場合は、`pnpm test tests/dialog` のように場所を指定する
- ブラウザを選ぶ場合は、`BROWSERS=webkit pnpm test` のように指定する
- WebKit のテストは macOS で実行する。Linux の WebKit は、ボタンを押したときのフォーカスが Safari と違う

テストは `tests/<コンポーネントの名前>/` に置く。同じファイルを、React 版と Hono 版の両方で実行する。Node.js・happy-dom・ブラウザのどれで実行するかは、ファイルの名前で決まる。詳しくは[テストの書き方](docs/testing.md)を参照。

### 見た目の確認

```bash
pnpm shoot before   # 変更する前に撮影する
pnpm shoot          # 変更したあとに撮影し、違いのあるコンポーネントを表示する
pnpm shoot view     # 違いをブラウザで確認する。終了は Ctrl+C
```

4 つのデザイン × light・dark × 2 つの幅の、16 の条件で撮影する。`Avatar 16 / 16 条件` は、16 の条件すべてで見た目が変わったことを示す。違いがあってもコマンドは失敗しない。撮影中のエラーと、横のはみ出しがあると失敗する。

比較には [reg-cli](https://github.com/reg-viz/reg-cli)、表示には [shot-viewer](https://github.com/ashunar0/shot-viewer) を使う。`pnpm shoot view` には、shot-viewer の `--port` と `--open` を指定できる。画像と比較の結果は `.shots/` に保存し、コミットしない。

PR と main への push では、GitHub Actions が同じ条件で撮影し、main の画像（PR では、main から分岐した時点のもの）と比べる。差分のある PR は、承認するまで、コミットの状態の `shot-viewer` が失敗になる。`shot-viewer` のリンク先の画面で「確認を開始」を押し、差分を確認して承認する。リンク先を開けるのは asahi だけ。失敗のままでもマージはできる。main では、未確認の差分があっても成功になる。

### 公開前のパッケージの使用

`pnpm build:packages --pack` で、npm に公開するのと同じファイルを `packages/.tarballs/` に作る。アプリの `pnpm-workspace.yaml` の `overrides` に、そのファイルの場所を書いてインストールする。書き方は [examples/design-css](examples/design-css/pnpm-workspace.yaml) と [examples/design-css-hono](examples/design-css-hono/pnpm-workspace.yaml) を参照。

## ライセンス

[MIT](LICENSE)。アイコンの形は [Lucide](https://lucide.dev) のもので、ISC License と MIT License（[THIRD_PARTY_LICENSES](packages/styles/THIRD_PARTY_LICENSES)）。`examples/design-css/designs/` の `DESIGN.md` は、[google-labs-code/design.md](https://github.com/google-labs-code/design.md) のもので、Apache License 2.0（[LICENSE](examples/design-css/designs/LICENSE)）。
