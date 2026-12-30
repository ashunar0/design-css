# zag-hono-jsx

[Zag.js](https://zagjs.com) を Hono JSX で使うためのアダプター。React の `@zag-js/react` にあたる。Zag.js の公式のパッケージではない。

## インストール

```bash
npm install zag-hono-jsx hono @zag-js/select
```

`@zag-js/select` の部分は、使うコンポーネントに合わせて変える。

| パッケージ | バージョン |
|---|---|
| `hono` | 5.0.6 以上の 5 系。`hono/jsx/signal` は実験的な機能なので、更新するときは動作を確認する |
| `@zag-js/*` | 1.49.2。使うコンポーネント（`@zag-js/select` など）も同じバージョンにそろえる |

## 使い方

`tsconfig.json` に `"jsx": "react-jsx"` と `"jsxImportSource": "hono/jsx"` を指定する。

```tsx
// src/main.tsx
import * as select from "@zag-js/select";
import { useId } from "hono/jsx";
import { render } from "hono/jsx/dom";
import { computed } from "hono/jsx/signal";
import { normalizeProps, useMachine, useSpreadProps, type PropTypes } from "zag-hono-jsx";

const items = ["東京", "大阪"];

function Select() {
  const service = useMachine(select.machine, {
    id: useId(),
    collection: select.collection({ items }),
  });
  const api = computed(() => select.connect(service, normalizeProps));
  const text = computed(() => api.value.valueAsString || "選択してください");

  return (
    <>
      <button {...useSpreadProps(() => api.value.getTriggerProps())}>{text}</button>
      <div {...useSpreadProps(() => api.value.getPositionerProps())}>
        <ul {...useSpreadProps(() => api.value.getContentProps())}>
          {items.map((item) => (
            <Item key={item} api={api} item={item} />
          ))}
        </ul>
      </div>
    </>
  );
}

type ItemProps = { api: { readonly value: select.Api<PropTypes, string> }; item: string };

function Item({ api, item }: ItemProps) {
  return <li {...useSpreadProps(() => api.value.getItemProps({ item }))}>{item}</li>;
}

render(<Select />, document.getElementById("root")!);
```

- `connect` は `computed` で包む。包まなくても動くが、状態が変わるたびにコンポーネント全体が再描画される
- 要素の属性は `useSpreadProps` で付ける。`{...api.value.getPositionerProps()}` のように直接展開すると、**開いたあとの操作で、一覧が画面の外に移動する**。Hono は `style` が変わると全体を消して書き直すので、Zag.js が要素に書いた位置も消えるため
- `useSpreadProps` は hook なので、繰り返しや条件の中では呼べない。一覧の項目は、上の `Item` のようにコンポーネントに分ける
- props の値には signal も渡せる（`value: city`）。signal から計算する場合は、`useMachine(machine, () => ({ … }))` のように関数で渡す

## API

| 名前 | 内容 |
|---|---|
| `useMachine(machine, props)` | Zag.js の状態の管理を始め、`service` を返す |
| `normalizeProps` | `connect` に渡す。属性の名前と値を Hono 用に変換する |
| `mergeProps(...props)` | 属性をまとめる。イベントは後ろに書いたものから順にすべて呼び、`class` と `style` はつなげる |
| `useSpreadProps(getProps, options?)` | 要素に付ける属性を返す。変わった属性だけを要素に書く。`options.isFixed(name)` が `true` を返した属性は書き換えない |
| `PropTypes`・`MaybeSignal` | 型 |

`useSpreadProps` の戻り値には `ref` が入っている。自分の `ref` も付ける場合は、両方を呼ぶ関数を渡し、`useSpreadProps` の `ref` が返す関数を、要素が外れるときに呼ぶ。

`zag-hono-jsx/signal` は `@design-css/hono` のためのもので、予告なく変わる。

## 公式のアダプターとの違い

- `useSpreadProps` は公式にない。理由は上のとおり
- 状態の管理には、公式の `@zag-js/vanilla` の `VanillaMachine` を使う
- 更新の単位は、読み取った値ごとではなく、コンポーネントごと。状態のどれかが変わると `connect` を再実行する
- Portal はない。必要な場合は `hono/jsx/dom` の `createPortal` を使う

## ライセンス

MIT
