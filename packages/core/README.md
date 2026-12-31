# @design-css/core

[`@design-css/react`](https://www.npmjs.com/package/@design-css/react) と [`@design-css/hono`](https://www.npmjs.com/package/@design-css/hono) が共通で使う処理。**どちらかを使うアプリでは、このパッケージを直接インストールしない。** 必要なバージョンが自動で入る。

直接使うのは、React も Hono も使わないアプリ（Astro のスクリプトなど）で、`@design-css/core/functions` の関数を使う場合だけ。

## インストール

```bash
npm install @design-css/core
```

## 使い方

```ts
// src/main.ts
import { createCopy, onHotkey } from "@design-css/core/functions";

const button = document.createElement("button");
button.textContent = "URL をコピー";
document.body.append(button);

const { copy } = createCopy((state) => {
  button.textContent = { idle: "URL をコピー", copied: "コピー済み", failed: "コピーできませんでした" }[state];
});
button.addEventListener("click", () => copy(location.href));

// 戻り値の関数を呼ぶと、登録を解除する
const stop = onHotkey("mod+k", () => document.querySelector<HTMLInputElement>("#search")?.focus());
window.addEventListener("pagehide", stop);
```

## 関数

| 書き方 | 用途 | 戻り値 |
|---|---|---|
| `isComposing(event)` | 日本語入力の変換中の判定。`keydown` のイベントを渡す | 変換中なら `true` |
| `focusFirstInvalid(container)` | エラーのある欄へのフォーカスの移動。`<form>` など、欄を囲む要素を渡す。`aria-invalid="true"` の付いた最初の欄に移る | なし |
| `readStorage(area, key)` | `localStorage`・`sessionStorage` の読み取り。`area` は `"local"` か `"session"` | 文字列。値がない場合と、使えない場合は `null` |
| `writeStorage(area, key, value)` | 同じ場所への保存。`value` は文字列。`null` を渡すと削除する | 保存できたかどうか（`true`・`false`） |
| `createCopy(onChange, timeout?)` | クリップボードへのコピー。`onChange` に `"idle"`・`"copied"`・`"failed"` を渡す。`timeout` は、結果を表示する時間（ミリ秒）。標準は `1500` | `{ copy, dispose }`。`copy(text)` は、コピーできたかどうかを Promise で返す。画面から消すときに `dispose()` を呼ぶ |
| `createSubmitGuard(onChange)` | 二重送信の防止。始まりと終わりに、`onChange` に `true`・`false` を渡す | `run`。`run(処理)` は、処理の結果を Promise で返す。前の処理が終わる前に呼ぶと、実行せずに `undefined` を返す |
| `warnBeforeLeave()` | 保存していない変更の警告。呼んでから解除するまで、ページを離れる前に確認を表示する | 解除する関数 |
| `trackHeading(headings, onChange, { root, line }?)` | 表示中の見出しの取得。`headings` は、見出しの要素を上から順に並べた配列。変わるたびに、`onChange` に見出しの要素を渡す | 終了する関数 |
| `watchVisible(element, onVisible, { root, margin }?)` | 要素が画面に近づいたことの検知。見えている間は 1 回だけ呼ぶ。続きを読み込んだら、終了して呼び直す | 終了する関数 |
| `onHotkey(keys, run)` | キーボードショートカット。`keys` は `"mod+k"`・`"mod+shift+p"`・`"/"` など。`mod` は、Mac では ⌘、ほかでは Ctrl | 解除する関数 |

最後の引数の `{ … }` は省略できる。

| 名前 | 標準 | 内容 |
|---|---|---|
| `root` | ページ全体 | スクロールする要素。一部だけがスクロールする場合に指定する。`watchVisible` では、指定しないと `margin` が無視される |
| `margin` | `800` | 画面に入る何 px 手前で `onVisible` を呼ぶか |
| `line` | `96` | 上端から何 px までに来た見出しを、表示中とみなすか。固定したヘッダーの高さより大きくする |

`@design-css/core/internal` は `@design-css/react` と `@design-css/hono` のためのもので、予告なく変わる。アプリからは使わない。

## ライセンス

MIT
