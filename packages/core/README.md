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

| 用途 | 名前 |
|---|---|
| 日本語入力の変換中の判定 | `isComposing` |
| エラーのある欄へのフォーカスの移動 | `focusFirstInvalid` |
| クリップボードへのコピー | `createCopy` |
| 二重送信の防止 | `createSubmitGuard` |
| 保存していない変更の警告 | `warnBeforeLeave` |
| `localStorage`・`sessionStorage` の読み書き | `readStorage`、`writeStorage` |
| 表示中の見出しの取得 | `trackHeading` |
| 要素が画面に入ったことの検知 | `watchVisible` |
| キーボードショートカット | `onHotkey` |

`@design-css/core/internal` は `@design-css/react` と `@design-css/hono` のためのもので、予告なく変わる。アプリからは使わない。

## ライセンス

MIT
