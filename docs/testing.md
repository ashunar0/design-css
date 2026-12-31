# テストの書き方

テストは Vitest で書き、`tests/<コンポーネントの名前>/` に置く。同じファイルを、React 版と Hono 版の両方で実行する。コマンドは [README](../README.md#チェックとテスト) を参照。

## 環境の選び方

実行する環境は、ファイルの名前で決まる。上から順に、確認したい内容を正しく確認できる最初の環境を選ぶ。

| ファイル名 | 環境 | 対象 | 例 |
|---|---|---|---|
| （`pnpm check`） | 静的なチェック | 型、CSS の規則、生成した Hono 版の一致 | `tests/types/` |
| `*.node.test.{ts,js}` | Node.js | 数と日付の解釈、ページ番号の計算、Hono 版への変換 | `tests/convert/` |
| `*.server.test.jsx` | Node.js | サーバーで作る HTML、属性 | `tests/tabs/tabs.server.test.jsx` |
| `*.dom.test.jsx` | happy-dom | 状態の土台、描き直しの回数 | `tests/state/` |
| `*.test.jsx` | Chromium | フォーカス、キー、マウス、位置、CSS、開閉、日本語の変換 | `tests/tabs/tabs.test.jsx` |
| `*.touch.test.jsx` | タッチ端末の Chromium | `(pointer: coarse)` か `(hover: none)` の CSS | `tests/touch/touch.react.touch.test.jsx` |
| `*.all.test.jsx` | Chromium・Firefox・WebKit | 基本の操作、ブラウザで差が出たもの | `tests/tabs/tabs.all.test.jsx` |

`tabs.hono.dom.test.jsx` のように `hono` か `react` を挟むと、片方だけで実行する。CSS は共通なので、CSS だけの確認は React 版だけで行う。

**フォーカス・CSS・開閉は、happy-dom に置かない。** タブを押せなくする、一覧を最前面に表示しない、といった不具合をわざと入れても、happy-dom のテストは通った。迷ったら Chromium に置く。

## 見本とテスト

画面は `scenes.jsx` に置き、React 版と Hono 版で共有する。違いは、次の名前で読み込んで吸収する。

| 名前 | 内容 |
|---|---|
| `#ui/tabs` | コンポーネント |
| `#jsx` | `useState` など（`react` か `hono/jsx`） |
| `#lib` | `mount(見本)`。画面に描き、テストが終わると片付ける |
| `#server` | `toHtml(見本)`。サーバーの HTML を文字列で返す |

- `@design-css/react` や `@design-css/hono` をまとめて読み込まない。どのコンポーネントを変えても、`pnpm test:changed` でそのテストが選ばれる。`#ui/` から、使うものだけを読み込む
- CSS は、使う側と同じ `@design-css/styles/tabs.css` のように読み込む
- サーバーの HTML から動き始めるテストは、`commands.serverHtml(ファイル, 名前)` で HTML を作り、`mount(見本, html)` に渡す
- `tests/html/` は、すべての `scenes.jsx` を読み込み、サーバーの HTML が React 版と Hono 版で同じことを確認する。見本を足すと、自動で対象になる

## 規則

- **固定の時間で待たない。** `expect.poll` か `expect.element` で、結果が変わるまで待つ
- **テストの名前は、保証する内容にする。** 不具合の再発を防ぐテストには、起きていたことをコメントに書く。修正を一時的に戻し、失敗することも確認する
- **コンソールのエラーと警告は、テストの失敗になる。** 警告を期待するテストは、内容を確認したあと、`console.error.mockClear()` で消す
- **描き直しの回数は、`window.renderNames` で確認する。** Hono が描いたコンポーネントの名前が入る。使う側のコンポーネントだけを数えると、中のコンポーネントの描き直しを見逃す

## 書き方に工夫が必要な操作

| 操作 | 書き方 | ブラウザ |
|---|---|---|
| 長押し、ダブルクリック | `userEvent.keyboard("{Enter>6/}")`、`dblClick`。もう一度 `keyboard` を呼ぶとキーが離れるので、押したまま待つときは `tests/press/press.test.jsx` の `enter` | 3 つ |
| 日本語の変換 | `tests/lib/composition.js` | Chromium。Safari のキーを再現する `pressLikeSafari` だけは 3 つ |
| タイムゾーンと今の時刻 | `tests/lib/device.js` の `setClock`。Node.js では `tests/lib/node-clock.js` | Chromium |
| ハイコントラスト表示、動きを減らす設定 | `tests/lib/device.js` の `emulateMedia` | Chromium |
| 指で押す | `tests/lib/device.js` の `putFinger`。タッチ端末の CSS も必要なら、`*.touch.test.jsx` に書く | Chromium |
| 画面の幅 | `page.viewport(390, 844)` | 3 つ |
| クリップボード | 同時に動くページで共有されるので、`writeText` を差し替える | 3 つ |

指の長押しは確認していない。Chromium に送るタッチの操作では、長押しと短く押したときを区別できない。

WebKit でも、Safari と同じく、ボタンを押したときにフォーカスは移らない。ただし Linux の WebKit では移るので、WebKit のテストは macOS で実行する。

## 設定の理由

`vitest.config.ts` の設定のうち、変えると失敗しやすいもの。

- **同時に動かす数は 4。** 標準の数では、負荷が高いときに Firefox が接続の時間切れで動かないことがあった
- **時間切れは標準より長い。** 操作は 15 秒、`expect.poll` は 10 秒、テスト 1 件は 60 秒
- **依存をすべて先に変換する。** 実行の途中で新しい依存が見つかると、ページが読み込み直され、テストが失敗する。`packages/*/package.json` から一覧を作るので、パッケージを足しても設定の変更は要らない
- **タッチ端末のテストは、ページを分ける。** テストの途中でタッチを有効にすると、元に戻しても、Linux では `(hover: none)` が true のまま残り、あとのテストに影響した
- **コンポーネントごとの CSS と `styles.css` は、`tests/lib/css-entries.ts` で JavaScript の import に展開する。** Vitest は CSS の `@import` の先をたどらないので、展開しないと、`button.css` を変えても Dialog のテストが選ばれない

`packages/core` のファイルは、React 版と Hono 版が `internal.ts` からまとめて読み込む。1 つ変えると、関係のないコンポーネントを含む約 560 件が動く（Chromium で 48 秒）。
