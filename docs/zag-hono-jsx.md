# zag-hono-jsx の設計

Zag.js には React・Solid・Vue・Svelte 用のアダプターがあり、Hono JSX 用はない。`zag-hono-jsx` は、Zag.js の状態の管理を Hono の signal につなぐ。使い方と公開している関数は [README](../packages/zag-hono-jsx/README.md) にある。

design-css を使わない Hono のアプリでも使えるので、`@design-css/hono` に含めず、単独で公開する。

## 担当の分け方

どのアプリでも同じ処理は `zag-hono-jsx` に、design-css の決まりは `@design-css/hono` に置く。`zag-hono-jsx` は `@design-css/hono` を読み込まない。

| 処理 | 置き場所 |
|---|---|
| `VanillaMachine` を signal につなぐ処理（開始・終了、変化の通知、props の更新） | `zag-hono-jsx` |
| 属性の名前と、`aria-*` の真偽の値の変換 | `zag-hono-jsx` の `normalizeProps` |
| 属性の直接の書き換え、`style` の変換 | `zag-hono-jsx` の `useSpreadProps` |
| `id` の生成、`dir` の指定、`readonly` の名前 | `@design-css/hono` |
| `connect` を中で呼び、`api()` を返す形 | `@design-css/hono`。React 版と 1 つのコードにするため |
| `Part`（`asChild`、子の属性の優先、ref をまとめる処理） | `@design-css/hono` |

`zag-hono-jsx/signal` は、`@design-css/hono` と共通で使う signal の処理（`read`・`isSignal`・`useOnce`・`afterUpdate`）。Zag.js は読み込まない。

## `useSpreadProps` が必要な理由

ほかのアダプターと同じ `<div {...api.getPositionerProps()}>` の書き方では、開いた一覧が、次の操作で画面の外に移動する。

Hono は、`style` のオブジェクトが変わると、全部を消して書き直す。Zag.js は一覧の位置を要素の `style` に直接書くので、一緒に消える。React と Solid は変わった項目だけを書くため、公式のアダプターには、この処理がない。Hono が変わった項目だけを書くようになれば、位置のための `useSpreadProps` は不要になる。

## `@zag-js/solid` との違い

| | `@zag-js/solid` | `zag-hono-jsx` | 理由 |
|---|---|---|---|
| 状態の管理 | 自前 | 公式の `VanillaMachine` を使う | 管理するコードを減らすため |
| 更新の単位 | 読み取った値ごと | Zag.js のコンポーネントごと。どれかが変わると `connect` を再実行する | `connect` は、はじめに状態をまとめて読む。値ごとに分けても、再実行の回数はほとんど減らない |
| props | 値か関数 | 値か関数。中の値は signal でもよい | Hono では signal をそのまま渡すため |
| `normalizeProps` の `onChange` | `onInput` に替える | 替えない | Hono が `input` イベントにつなぐ |
| `normalizeProps` の `aria-*` | そのまま | 真偽の値を文字列にする | Hono は `true` を `""` に、`false` を属性なしにする |
| 数値の `style` | そのまま | そのまま。`useSpreadProps` は `px` を付ける | Hono と同じ規則 |
| `mergeProps` | getter で、読むたびにまとめる | 呼んだときにまとめる。signal は値を読む | Hono の JSX は、展開するときに getter を読み終える |
| `Key` | 公開 | なし | Hono の `key` を使う |
| `useSyncExternalStore` | 公開 | なし | Hono に同じ名前の hook がある |

## 速度のための処理

200 項目の Select や Combobox の操作で遅くならないように、次のようにしている。変更するときは、操作の時間を計測する。

- **`VanillaMachine` に渡す props**: 設定を 1 つ読むたびに全部をコピーするので、`id` などは作るときだけ渡す
- **使う側の属性の変換**: signal がなければ、描画するときに 1 回だけ変換する。`computed` で包むと、毎回変換するより遅い
- **要素ごとに作る signal と `computed`**: `useSpreadProps` の中で 1 つにまとめる

## 確認した範囲

`tests/zag-hono-jsx/` のテストで、design-css を使わない Select の操作を 3 つのブラウザで、`useMachine` などの単体の動作とサーバーの HTML をブラウザなしで確認する。使ったことのある Zag.js のコンポーネントは、`@design-css/hono` が使う Select・Combobox・Menu・Toast・DatePicker の 5 つだけ。
