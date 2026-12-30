# @design-css/react

`design.css` を 1 枚書くと、デザインが反映される React のコンポーネント。色・書体・角丸・影などの値を CSS 変数で書くだけで、39 個のコンポーネントの見た目が決まる。

キーボード操作、フォーカスの管理、読み上げソフトへの対応は、コンポーネントに含まれている。Hono JSX で使う場合は `@design-css/hono` をインストールする。

## インストール

```bash
npm install @design-css/react @design-css/styles react react-dom
```

- `@design-css/react` と `@design-css/styles` は、同じバージョンにする
- React 19 に対応している

## 使い方

1. `design.css` の雛形をコピーし、値を書き換える。そのままでも表示できる

   ```bash
   cp node_modules/@design-css/styles/design.template.css src/design.css
   ```

2. CSS を読み込む。`styles.css` を最初に書く

```css
/* src/app.css */
@import "@design-css/styles/styles.css";
@import "./design.css";
@import "@design-css/styles/page.css";
```

   Tailwind CSS 4 を使う場合は、次の順に書く。`tailwind.css` を読み込むと、`text-fg-muted`・`bg-surface`・`rounded-md` など、`design.css` の値を使うクラスが追加される。

```css
@import "@design-css/styles/styles.css";
@import "tailwindcss";
@import "./design.css";
@import "@design-css/styles/page.css";
@import "@design-css/styles/tailwind.css";
```

3. コンポーネントを使う

```tsx
// src/main.tsx
import { createRoot } from "react-dom/client";
import { Button, Dialog, Field } from "@design-css/react";
import "./app.css";

function App() {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button>拠点を追加</Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>拠点の追加</Dialog.Title>
        <Dialog.Body>
          <Field.Root required>
            <Field.Label>
              拠点名
              <Field.RequiredIndicator />
            </Field.Label>
            <Field.Input name="name" />
          </Field.Root>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.CloseTrigger asChild>
            <Button emphasis="outline">キャンセル</Button>
          </Dialog.CloseTrigger>
          <Button>保存</Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
```

`design.css` の書き方と、一部のコンポーネントだけ見た目を変える方法は、`@design-css/styles` の README にある。

## コンポーネント

| 用途 | コンポーネント |
|---|---|
| ボタン・リンク | `Button`、`IconButton`、`Link`、`Actions`（ボタンを並べる行） |
| 入力 | `Field`（ラベル・補足文・エラー文）、`Input`、`Textarea`、`PasswordInput`、`NumberInput`、`Checkbox`、`RadioGroup`、`Switch`、`Select`、`Combobox`、`DatePicker`、`FileUpload` |
| 前面に表示 | `Dialog`、`Popover`、`Tooltip`、`Menu`、`Toaster`（[通知](#通知)） |
| 情報の表示 | `Table`、`Card`、`Badge`、`Tag`、`Avatar`、`DescriptionList`、`Timeline`、`Alert`、`Progress`、`Spinner`、`Icon` |
| ナビゲーション | `Tabs`、`Breadcrumbs`、`Pagination`、`Steps`、`Sidebar` |
| レイアウト・補助 | `AppShell`、`VisuallyHidden` |

`Dialog`・`Field`・`Select` のように複数の要素からなるものは、`Dialog.Root`・`Dialog.Content` のような形で組み合わせる。指定できる props は、型定義で確認できる。

候補の一覧を組み立てる場合は、次の関数も使う。`<Select items={…} />` のように `items` を渡す書き方では不要。

| 名前 | 用途 |
|---|---|
| `createListCollection` | `Select.Root` の `collection` に渡す候補の一覧を作る。複数選択や、候補のグループ分けをする場合に使う |
| `useComboboxCollection` | `Combobox.Root` に渡す候補の一覧を作り、入力した文字で絞り込む。サーバーで検索する場合は使わない |

### 通知

`Toaster` をアプリに 1 つだけ置き、`toaster` の関数で表示する。`Toaster` がないと、何も表示されない。

```tsx
// src/save-button.tsx
import { Button, Toaster, toaster } from "@design-css/react";

export function SaveButton() {
  return <Button onClick={() => toaster.success({ title: "保存しました" })}>保存</Button>;
}

export function App() {
  return (
    <>
      <SaveButton />
      <Toaster />
    </>
  );
}
```

- 種類は `success`・`error`・`warning`・`info`・`loading`。アイコンのない通知は `toaster.create({ title })` で表示する
- `description` で説明、`action: { label, onClick }` でボタンを付けられる
- 5 秒で消える。`duration` にミリ秒で指定すると変えられる。`loading` は自動では消えない
- 画面の下部にメニューを固定している場合は、`:root` に `--ui-toast-offset-bottom: 5rem` のように書き、下端からの距離を変える。標準は `1rem`

## 関数

`@design-css/react/functions` には、コンポーネントを使わない画面でも使える関数と hooks がある。

```tsx
// src/copy-button.tsx
import { Button } from "@design-css/react";
import { useCopy } from "@design-css/react/functions";

const labels = { idle: "コピー", copied: "コピー済み", failed: "コピーできませんでした" };

export function CopyButton({ text }: { text: string }) {
  const { state, copy } = useCopy();
  return <Button onClick={() => copy(text)}>{labels[state]}</Button>;
}
```

| 用途 | 名前 |
|---|---|
| 日本語入力の変換中の判定 | `isComposing` |
| エラーのある欄へのフォーカスの移動 | `focusFirstInvalid` |
| クリップボードへのコピー | `useCopy` |
| 二重送信の防止 | `useSubmitGuard` |
| 保存していない変更の警告 | `useLeaveWarning` |
| `localStorage`・`sessionStorage` の読み書き | `readStorage`、`writeStorage` |
| 表示中の見出しの取得 | `useCurrentHeading` |
| 要素が画面に入ったことの検知 | `useVisible` |
| キーボードショートカット | `useHotkey` |

hooks を使わない `createCopy`・`createSubmitGuard`・`warnBeforeLeave`・`trackHeading`・`watchVisible`・`onHotkey` も、同じ場所から読み込める。使い方は `@design-css/core` の README にある。

## 注意点

- Dialog は `<form>` の外に置く。中に置くと、Dialog の中の入力欄で Enter を押したときに、外側のフォームが送信される
- `Field.ErrorText` は、`{error && <Field.ErrorText>…}` のように条件を付けず、常に置く。エラーがない間は表示されない。エラーと同時に追加すると、Safari で読み上げられない
- リセットボタンのあるフォームで、`Checkbox`・`Switch`・`RadioGroup` の値をアプリの状態で持つ場合は、リセットするときに状態も戻す。戻さないと、表示が変わらない
- `Breadcrumbs` の中に TanStack Router の `Link` を置く場合は、`activeOptions={{ exact: true }}` を指定する。指定しないと、上の階層のリンクも現在のページとして読み上げられる
- jsdom では、Dialog や Select などを開く操作のテストはできない。`showModal` や `showPopover` がないため、ブラウザでテストする
- 中で Zag.js 1.49.2 を使っている。アプリでも Zag.js を使う場合は、同じバージョンにそろえる。違うと 2 つ入り、重なった一覧を Esc で閉じる順番などが正しく動かないおそれがある

## ライセンス

MIT
