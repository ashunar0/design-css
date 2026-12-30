# design-css-hono

[design-css](../design-css/README.md) と同じ画面を、Hono JSX で作ったアプリ。同じ CSS のままで、React 版と同じ見た目になる例。React は依存に入れていない。

```bash
pnpm build:packages --pack   # リポジトリのルートで実行する
pnpm install
pnpm dev
```

| URL | 内容 |
|---|---|
| http://localhost:5393/?design=paws-and-paths | Paws & Paths |
| http://localhost:5393/?design=totality-festival | Totality Festival |

`&parts=off` を付けると、`design.css` だけを読み込む。画面の上部でも切り替えられる。

デザインの CSS は、React 版の [`designs/`](../design-css/designs) をそのまま読み込む。このフォルダにはコピーを置かない。

## React 版との書き方の違い

ファイルの構成と、コンポーネントの名前・組み立て方は同じ。

| 内容 | React 版 | Hono 版 |
|---|---|---|
| コンポーネントの読み込み | `@design-css/react` | `@design-css/hono` |
| 関数の読み込み | `@design-css/react/functions` | `@design-css/hono/functions` |
| 状態 | `useState` | `signal`。コンポーネントには、signal のまま渡せる（`open={open}`、`loading={saving}`） |
| 状態から計算する値 | `invalid={Boolean(errors.name)}` | `invalid={computed(() => Boolean(errors.value.name))}` |
| 属性の名前 | `className`、`noValidate`、`autoComplete` | `class`、`novalidate`、`autocomplete` |
| 真偽の `aria-*` | `aria-pressed={selected}` | `aria-pressed={selected ? "true" : "false"}` |
| イベントの型 | `FormEvent<HTMLFormElement>` | `Event`。`currentTarget` は型を指定して使う |

`hono` は 5.0.6 以上が必要。理由は[制限と未確認の内容](../../docs/limitations.md#必要な-hono-のバージョン)を参照。
