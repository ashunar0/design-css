# README の書き換え案

今のチェックを消すときに、README の「チェックとテスト」を次の内容に置き換える。それまで README は変更しない。

## 置き換える内容

---

### チェックとテスト

コミットの前に `pnpm check` を実行する。型、oxlint、整形（oxfmt）、CSS の規則、コンポーネントごとの CSS の漏れ、Hono 版の一致、依存の書き忘れ、パッケージの README にある名前を、数秒で確認する。整形は `pnpm fmt` で修正する。Markdown と、生成した Hono 版は整形しない。

oxlint の指摘を外す場合は、`oxlint-disable-next-line 規則 -- 理由` と書く。JSX の子の位置では `{/* */}` に書く。`//` で書くと、画面に文字として表示される。

テストは Vitest で書く。

| コマンド | 内容 | 実行するとき |
|---|---|---|
| `pnpm test:changed` | 変更に関係するテストだけを、Chromium で実行する | 作業中、コミットの前 |
| `pnpm test` | すべてのテストを、Chromium・Firefox・WebKit で実行する | 公開の前 |
| `pnpm check:jsdom` | jsdom で表示しても失敗しないこと | 公開の前 |
| `pnpm check:install` | 公開するファイルを npm・yarn・bun・pnpm でインストールし、README の例をビルドできること。先に `pnpm build:packages --pack` を実行する | 公開の前 |
| `pnpm shoot` | 確認画面の画像を撮る | CSS を変えたとき、公開の前 |

- `pnpm test:changed` は、コミットしていない変更だけを対象にする。コミットした分も含める場合は、`pnpm test:changed main` のように比べる相手を指定する
- 1 つのコンポーネントだけを実行する場合は、`pnpm test tests/dialog` のように場所を指定する
- ブラウザを選ぶ場合は、`BROWSERS=webkit pnpm test` のように指定する
- WebKit のテストは macOS で実行する。Linux の WebKit は、ボタンを押したときのフォーカスが Safari と違う

テストは `tests/<コンポーネントの名前>/` に置く。同じファイルを、React 版と Hono 版の両方で実行する。実行する環境は、ファイルの名前で決まる。

| 名前 | 環境 | 対象 |
|---|---|---|
| `*.node.test.{ts,js}` | Node.js | 計算、変換 |
| `*.server.test.jsx` | Node.js | サーバーで作る HTML |
| `*.dom.test.jsx` | happy-dom | 状態の土台、描き直しの回数、属性 |
| `*.test.jsx` | Chromium | フォーカス、キー、位置、CSS、開閉 |
| `*.all.test.jsx` | Chromium・Firefox・WebKit | 基本の操作、ブラウザで差が出たもの |

`tabs.hono.dom.test.jsx` のように `hono` か `react` を挟むと、片方だけで実行する。フォーカス・CSS・開閉のテストは、happy-dom では不具合があっても通ることがあるので、ブラウザで実行する。

---

## ほかに変更する箇所

| 場所 | 変更 |
|---|---|
| README の「リポジトリの構成」 | `tests/` を「テスト」として足し、`scripts/` を「ビルド、チェック」にする |
| `package.json` | 移し終わった `check:*` を消す。残すのは `check`、`check:css`・`check:deps`・`check:entries`・`check:hono`・`check:readme`、`check:jsdom`、`check:install` |
| `docs/release.md` の手順 2 | 「3 つのブラウザのチェックも行う」を `pnpm test` に置き換える。GitHub Actions を使う場合は `list-fixes.md` の案に従う |

## 先に決めること

- **Node.js のバージョン。** この Mac の標準は 20.19.6 で、そのままでは `pnpm test` が動かない。README の「22.22.2 以上」は満たしていない。リポジトリに `.node-version`（24 系）を置くか、標準のバージョンを上げる必要がある。
- `pnpm test:changed` を Chromium だけにすること。GitHub Actions の普段の実行（`list-fixes.md`）と合わせた。
