# 関数の使い方

コンポーネントを使わないアプリでも使える関数。CSS も Zag.js も読み込まない。

| 読み込む場所 | 中身 | 依存 |
|---|---|---|
| `@design-css/react/functions` | 動きの本体と、React の hooks | `react` |
| `@design-css/hono/functions` | 動きの本体と、Hono JSX 用の hooks。状態は signal で返す | `hono`（5.0.6 以上） |
| `@design-css/core/functions` | 動きの本体だけ。React も Hono も使わないアプリ用 | なし |

React と Hono では、同じ 16 個の名前で読み込める。

| 用途 | 本体 | React・Hono |
|---|---|---|
| 日本語入力の変換中の判定 | `isComposing` | 本体をそのまま使う |
| エラーのある欄への移動 | `focusFirstInvalid` | 本体をそのまま使う |
| クリップボードへのコピー | `createCopy` | `useCopy` |
| 二重送信の防止 | `createSubmitGuard` | `useSubmitGuard` |
| 保存していない変更の警告 | `warnBeforeLeave` | `useLeaveWarning` |
| ブラウザへの保存 | `readStorage`、`writeStorage` | 本体をそのまま使う |
| いま読んでいる見出し | `trackHeading` | `useCurrentHeading` |
| 続きの読み込み | `watchVisible` | `useVisible` |
| キーボードショートカット | `onHotkey` | `useHotkey` |

本体は、`warnBeforeLeave`・`trackHeading`・`watchVisible`・`onHotkey` が解除の関数を返し、`createCopy`・`createSubmitGuard` が状態の変化を `onChange` で伝える。React と Hono 以外（Astro のスクリプトなど）では、本体を直接使う。

## 日本語入力の変換中の判定

変換を確定する Enter で、送信などをしないために使う。React のイベントも、ブラウザのイベントも渡せる。

```tsx
<textarea
  onKeyDown={(event) => {
    if (event.key === "Enter" && !event.shiftKey && !isComposing(event)) send();
  }}
/>
```

- Hono では、引数に型を書く（`(event: KeyboardEvent) => …`）
- `event.isComposing` だけでは足りない。Safari は、変換を確定する Enter で `isComposing` を `false` にする

## エラーのある欄への移動

エラーの state を更新した直後に呼ぶ。画面の更新を待ってから、最初のエラーの欄に移る。

```tsx
// React
setErrors(result.errors);
focusFirstInvalid(formRef.current);

// Hono
errors.value = result.errors;
focusFirstInvalid(formRef.current);
```

- 欄は `aria-invalid="true"` で探す。Hono では `true` ではなく、文字列の `"true"` を渡す
- ほかの注意点は、[使い方の詳細](guide.md#入力エラーのある欄へのフォーカスの移動)を参照

## クリップボードへのコピー

`state` は `"idle"`・`"copied"`・`"failed"`。1.5 秒後に `"idle"` に戻る。時間は `useCopy(3000)` のように変えられる。

```tsx
// React
const { state, copy } = useCopy();
<button type="button" onClick={() => copy(url)}>
  {{ idle: "コピー", copied: "コピー済み", failed: "コピーできませんでした" }[state]}
</button>

// Hono
const { state, copy } = useCopy();
const label = computed(() => ({ idle: "コピー", copied: "コピー済み", failed: "コピーできませんでした" })[state.value]);
<button type="button" onClick={() => copy(url)}>{label}</button>
```

- 内容を取得してからコピーする場合は、`await` せずに Promise のまま渡す。取得に時間がかかると、Safari と Firefox が、押した直後ではないコピーを拒否するため

  ```ts
  copy(fetch(path).then((response) => response.text()));
  ```

- https と localhost 以外では、ブラウザがコピーに対応していないので `"failed"` になる

## 二重送信の防止

`run` に渡した処理が終わるまで、次の `run` を無視する。

```tsx
// React
const { isPending, run } = useSubmitGuard();
const submit = (event: FormEvent) => {
  event.preventDefault();
  void run(async () => {
    const result = await save();
    setErrors(result.errors);
  });
};
<form onSubmit={submit}>
  <Button type="submit" loading={isPending}>保存</Button>
</form>

// Hono。isPending は signal
const { isPending, run } = useSubmitGuard();
<form onSubmit={(event: Event) => { event.preventDefault(); void run(save); }}>
  <button type="submit" aria-disabled={computed(() => (isPending.value ? "true" : "false"))}>保存</button>
</form>
```

- `run` は、処理の結果を返す。受け付けなかった場合は `undefined` になる。成功したかどうかを返す処理なら、`(await run(send)) ?? false` と書ける
- 処理が失敗しても、次の送信を受け付ける。例外は `run` の返り値の Promise に渡る。`save` の中で処理しない場合は、`run(save).catch(...)` で受け取る
- 保存したあとに画面を移動する場合は、移動が終わるまでの処理を `run` の中に入れる。先に終わると、移動するまでの間にもう一度送信できる
- 同じ画面に送信が 2 つあり、別々に受け付ける場合は、`useSubmitGuard` を 2 回呼ぶ
- 通信の再試行や、別のタブからの送信は防げない。サーバー側でも、同じ内容の送信を判定する

次の場合は使わない。

- TanStack Query の `mutate` で送信する。`mutate` は終わりを待てる値を返さないので、`run` がすぐに終わり、二重送信を防げない。`run(() => mutation.mutateAsync(values))` と書ける場合だけ使う
- 一覧の行ごとの操作のように、対象が違えば同時に受け付ける。`run` は、処理中はどの対象も受け付けない。処理中の対象の ID を `Set` で持ち、同じ ID だけを無視する処理をアプリに書く

## 保存していない変更の警告

`isDirty` が `true` の間、ページを閉じるときと、別のページに移動するときに、ブラウザの確認を表示する。

```tsx
const allowLeave = useLeaveWarning(isDirty); // React は真偽の値、Hono は signal を渡す

const submit = () => run(async () => {
  await save();
  allowLeave();
  location.href = "/invoices";
});
```

- 保存した直後に `location` で移動する場合は、`allowLeave()` を先に呼ぶ。`isDirty` を `false` にするだけでは、移動に間に合わず、確認が表示される（Chromium で確認した）
- `allowLeave()` のあとは、`isDirty` が一度 `false` に戻るまで表示しない
- アプリの中の画面の移動では表示しない。ルーターの機能を使う

## ブラウザへの保存

```ts
const theme = readStorage("local", "theme"); // 値がない場合と、使えない場合は null
writeStorage("session", "draft", text);
writeStorage("session", "draft", null); // 削除
```

- 保存が禁止されたブラウザと、容量を超えた場合は、例外にせず `false` を返す。前の値は残る
- 保存できたかどうかを返すので、`useEffect(() => writeStorage(…))` と書くと型エラーになる。`useEffect(() => { writeStorage(…); }, [text])` のように、`{}` で囲む
- 文字列だけを扱う。`JSON.parse` は使う側で行い、壊れた値に備える
- `<head>` に直接書くスクリプトでは import できないので、`try` を自分で書く

## いま読んでいる見出し

見出しの要素を返す。上端から 96px までに来た見出しを、読み始めたものとみなす。

```tsx
// React
const current = useCurrentHeading(() => document.querySelectorAll<HTMLElement>(".post h2, .post h3"));
<a href={`#${id}`} aria-current={current?.id === id ? "location" : undefined}>{title}</a>

// Hono。current は signal
const current = useCurrentHeading(() => document.querySelectorAll<HTMLElement>(".post h2, .post h3"));
<a href={`#${id}`} aria-current={computed(() => (current.value?.id === id ? "location" : undefined))}>{title}</a>
```

| 項目 | 内容 |
|---|---|
| `line` | 基準の位置（px）。固定したヘッダーの高さと、CSS の `scroll-margin-top` 以上にする |
| `root` | ページの一部だけがスクロールする場合の、その要素の ref |
| `key` | ページの内容が変わったときに変わる値（Hono は signal）。変わると、見出しを探し直す |

## 続きの読み込み

一覧の最後に置いた要素が、画面の 800px 手前まで近づいたら呼ぶ。

```tsx
// React
const endRef = useRef<HTMLDivElement>(null);
useVisible(endRef, hasNext && !isLoading && !isError, loadNext);
<div ref={endRef} />

// Hono。2 つ目は signal
const endRef = useRef<HTMLDivElement>(null);
useVisible(endRef, computed(() => state.value === "idle"), loadNext);
<div ref={endRef} />
```

- 2 つ目の引数は、読み込み中は `false` にし、終わったら `true` に戻す。続きを足しても画面が埋まらない場合に、さらに読み込むため
- 失敗したあとも `false` にする。`true` のままだと、すぐに再試行を繰り返す
- 一覧だけがスクロールする場合は、`{ root: scrollRef }` を渡す。渡さないと、手前の距離が無視される

## キーボードショートカット

`mod` は、Mac では ⌘、ほかでは Ctrl。

```tsx
useHotkey("mod+k", () => setOpen(true)); // Hono は open.value = true
useHotkey("mod+shift+p", openCommands);
useHotkey("/", () => searchRef.current?.focus());
```

- 押し続けても 1 回だけ実行する。その間、ブラウザに割り当てられた動作も止める
- 日本語入力の変換中は実行しない
- `mod` のないキーは、文字の入力欄の中では実行しない。`mod` のあるキーは、入力欄の中でも実行する
- 使えるのは `mod` と `shift` だけ。`ctrl` や `alt` を書くと例外になる
- 1 つの入力欄だけで使うキー（⌘Enter で送信など）は、その欄の `onKeyDown` に書く

## 確認した範囲

`pnpm check:functions` で、同じ内容の React と Hono のページを、Chromium・Firefox・WebKit で確認する。次の内容は確認していない。

- 実機の Safari、iOS、Android、Windows。Windows のキーは、`navigator.platform` を書き換えて確認した
- 実際の日本語入力ソフト。変換中のキーは、同じ形のイベントを送って確認した
- ⌘K などが割り当てられているブラウザの動作を、止められるか。`preventDefault` を呼ぶことだけを確認した
