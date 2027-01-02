# @design-css/hono

`design.css` を 1 枚書くと、デザインが反映される Hono JSX のコンポーネント。色・書体・角丸・影などの値を CSS 変数で書くだけで、61 個のコンポーネントの見た目が決まる。

キーボード操作、フォーカスの管理、読み上げソフトへの対応は、コンポーネントに含まれている。状態は `hono/jsx/signal` の signal で扱う。React で使う場合は `@design-css/react` をインストールする。

## インストール

```bash
npm install @design-css/hono @design-css/styles hono
```

- `@design-css/hono` と `@design-css/styles` は、同じバージョンにする
- `hono` は 5.0.6 以上にする。それより前のバージョンでは、入力中に Dialog が閉じることがある
- `tsconfig.json` に `"jsx": "react-jsx"` と `"jsxImportSource": "hono/jsx"` を指定する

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

   `page.css` は省略できる。ページの背景・文字と、アプリで書いたリンクやボタンのフォーカスの枠を、`design.css` の値にする。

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
import { render } from "hono/jsx/dom";
import { Button, Dialog, Field } from "@design-css/hono";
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
            <Button variant="outline">キャンセル</Button>
          </Dialog.CloseTrigger>
          <Button>保存</Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

render(<App />, document.getElementById("root")!);
```

`design.css` の書き方と、一部のコンポーネントだけ見た目を変える方法は、`@design-css/styles` の README にある。

### signal の受け渡し

`open`・`value`・`disabled` などの変わる値には、signal をそのまま渡せる。値が変わると、そのコンポーネントだけが更新される。

```tsx
// src/confirm.tsx
import { computed, signal } from "hono/jsx/signal";
import { Button, Checkbox } from "@design-css/hono";

const agreed = signal(false);

export function Confirm() {
  return (
    <>
      <Checkbox checked={agreed} onChange={(event: Event) => (agreed.value = (event.target as HTMLInputElement).checked)}>
        利用規約に同意する
      </Checkbox>
      <Button disabled={computed(() => !agreed.value)}>登録</Button>
    </>
  );
}
```

### `asChild` の見た目

`asChild` を指定すると、要素を追加せず、子の要素に動作と属性を渡す。子に `@design-css/hono` のコンポーネントを渡した場合、見た目は子のものになる。`Menu.Item`・`Command.Item`・`TreeView.Item` などの項目をリンクにする場合は、`<a>` かルーターの `Link` を渡す。このライブラリの `Link` を渡すと、項目の余白や、カーソルの位置を示す背景が付かない。

## コンポーネント

| 用途 | コンポーネント |
|---|---|
| ボタン・リンク | `Button`、`IconButton`、`Link`、`Clipboard`（[コピーボタン](#コピーボタン)）、`Toggle`・`ToggleGroup`（[オンとオフを切り替えるボタン](#オンとオフを切り替えるボタン)）、`Actions`（ボタンを並べる行） |
| 入力 | `Field`（ラベル・補足文・エラー文）、`Fieldset`（[複数の入力欄の見出し](#複数の入力欄の見出し)）、`Input`、`Textarea`、`Affix`（[入力欄の前後の文字やボタン](#入力欄の前後の文字やボタン)）、`PasswordInput`、`PinInput`（[認証コードの入力](#認証コードの入力)）、`NumberInput`、`Checkbox`、`RadioGroup`、`SegmentGroup`（[表示の切り替え](#表示の切り替え)）、`Switch`、`Slider`（[おおよその値の選択](#おおよその値の選択)）、`Select`、`Combobox`、`TagsInput`（[自由に入力するタグ](#自由に入力するタグ)）、`DatePicker`、`TimeInput`（[時刻の入力](#時刻の入力)）、`FileUpload` |
| 前面に表示 | `Dialog`、`Drawer`（[画面の端から開くパネル](#drawer)）、`Popover`、`Tooltip`、`HoverCard`（[リンク先の情報の表示](#リンク先の情報の表示)）、`Menu`（[右クリックのメニュー](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#右クリックのメニュー)）、`Command`（[コマンドパレット](#コマンドパレット)）、`Toaster`（[通知](#通知)） |
| 情報の表示 | `Heading`（[見出し](#見出し)）、`Table`、`Card`、`Badge`、`Tag`、`Avatar`、`DescriptionList`、`Timeline`、`TreeView`（[階層の表示](#階層の表示)）、`Alert`、`Empty`（[データがないときの表示](#データがないときの表示)）、`Progress`、`Spinner`、`Skeleton`（[読み込み中の仮の表示](#読み込み中の仮の表示)）、`Icon`、`Kbd`（キーボードのキー） |
| ナビゲーション | `Tabs`、`Breadcrumbs`、`Pagination`、`Steps`、`Sidebar` |
| レイアウト・補助 | `AppShell`（[画面全体の枠](#画面全体の枠)）、`Splitter`（[領域の分割](#領域の分割)）、`Collapsible`・`Accordion`（[開閉する表示](#開閉する表示)）、`Separator`（区切り線）、`VisuallyHidden` |

`Dialog`・`Field`・`Select` のように複数の要素からなるものは、`Dialog.Root`・`Dialog.Content` のような形で組み合わせる。指定できる props は、型定義で確認できる。

候補の一覧を組み立てる場合は、次の関数も使う。`<Select items={…} />` のように `items` を渡す書き方では不要。

| 名前 | 用途 |
|---|---|
| `createListCollection` | `Select.Root` の `collection` に渡す候補の一覧を作る。複数選択や、候補のグループ分けをする場合に使う |
| `useComboboxCollection` | `Combobox.Root` に渡す候補の一覧を作り、入力した文字で絞り込む。サーバーで検索する場合は使わない |

### 見出し

ページ・セクション・小見出しの 3 段階の大きさを `size` で指定する。見出しのレベルは、大きさに合わせて決まる。

| `size` | 用途 | 標準の大きさ | レベル |
|---|---|---|---|
| `lg` | ページ | 24px | `h1` |
| `md`（標準） | セクション | 20px | `h2` |
| `sm` | 小見出し | 16px | `h3` |

```tsx
// src/expenses-page.tsx
import { Card, Heading } from "@design-css/hono";

export function ExpensesPage() {
  return (
    <main>
      <Heading size="lg">経費申請</Heading>
      <Heading>承認待ちの申請</Heading>
      <Card.Root>
        <Card.Title>大阪支社との打ち合わせ</Card.Title>
      </Card.Root>
      <Heading size="sm" asChild>
        <h2>お知らせ</h2>
      </Heading>
    </main>
  );
}
```

- 大きさを変えずにレベルを変える場合は、`asChild` を指定し、`h1` から `h6` までの要素を子に渡す
- 前後の余白はない。置く場所に合わせて、使う側で指定する
- `Card`・`Dialog`・`Drawer`・`Popover`・`Alert` の中では、`Card.Title` など、それぞれの `Title` を使う

### 読み込み中の仮の表示

`Skeleton` は、読み込みが終わるまで内容の代わりに置く灰色の面。大きさと形は、`className` か `style` で指定する。

`text` を付けると、高さが周りの文字の 1 行分になる。見出しや表のセルの中に置けば、読み込みが終わっても高さが変わらない。

```tsx
// src/member-card.tsx
import { Avatar, Card, Skeleton } from "@design-css/hono";

export function MemberCard({ name }: { name: string | undefined }) {
  return (
    <Card.Root aria-busy={name === undefined ? "true" : undefined}>
      {name === undefined ? (
        <Skeleton style={{ width: "2.5rem", height: "2.5rem", borderRadius: "50%" }} />
      ) : (
        <Avatar name={name} />
      )}
      <Card.Title>{name ?? <Skeleton text style={{ width: "8rem" }} />}</Card.Title>
    </Card.Root>
  );
}
```

`Skeleton` は読み上げない。読み込み中であることは、囲む要素の `aria-busy` や、`Spinner` で伝える。

### データがないときの表示

検索の結果や一覧が 0 件のときに、`Empty` で理由と次の操作を表示する。

```tsx
// src/no-invoices.tsx
import { Button, Empty } from "@design-css/hono";

export function NoInvoices({ onClear }: { onClear: () => void }) {
  return (
    <Empty.Root>
      <Empty.Title>該当する請求書がありません</Empty.Title>
      <Empty.Description>検索条件を変更してください。</Empty.Description>
      <Empty.Actions>
        <Button onClick={onClear}>条件をクリア</Button>
      </Empty.Actions>
    </Empty.Root>
  );
}
```

- `Empty.Icon` を `Empty.Title` の前に置くと、丸い面の中にアイコンを表示する。どのパーツも省略できる
- Card や Dialog の中など、すでに枠がある場所では、`Empty.Root` に `variant="plain"` を指定すると、枠と背景がなくなる
- 見出しは `h3`。レベルを変える場合は、`Empty.Title` に `asChild` を指定する

### コピーボタン

`Clipboard` は、`value` の文字列をコピーするボタン。押すと、アイコンが 1.5 秒間、コピーできた場合はチェックに、できなかった場合は「!」に変わる。結果は読み上げでも伝わる。

```tsx
// src/invite-link.tsx
import { Clipboard, Field } from "@design-css/hono";

export function InviteLink({ url }: { url: string }) {
  return (
    <Field.Root>
      <Field.Label>招待リンク</Field.Label>
      <Field.Input readonly value={url} />
      <Clipboard value={url} variant="outline">
        リンクをコピー
      </Clipboard>
    </Field.Root>
  );
}
```

| 名前 | 標準 | 内容 |
|---|---|---|
| `value` | なし（必須） | コピーする文字列 |
| `label` | `コピー` | アイコンだけのボタンの名前。文字を渡さない場合に使う。コピーする内容ごとに変える |
| `copiedLabel` | `コピーしました` | コピーできたときに読み上げる文 |
| `failedLabel` | `コピーできませんでした` | コピーできなかったときに読み上げる文 |
| `timeout` | `1500` | 結果のアイコンを表示する時間（ミリ秒） |

- ほかの props は `Button` と同じ。文字を渡さない場合は `IconButton` になる
- サーバーから取得した文字列をコピーする場合や、結果を通知で表示する場合は、[`useCopy`](#関数) を使う
- `https` でも `localhost` でもないページでは、ブラウザの制限でコピーできない

### 開閉する表示

1 か所だけを開閉する場合は `Collapsible`、見出しと中身の組を並べる場合は `Accordion` を使う。

```tsx
// src/help.tsx
import { Accordion, Collapsible } from "@design-css/hono";

export function Help() {
  return (
    <>
      <Accordion.Root defaultValue={["deadline"]}>
        <Accordion.Item value="deadline">
          <Accordion.ItemTrigger>締め日はいつですか</Accordion.ItemTrigger>
          <Accordion.ItemContent>毎月 25 日です。</Accordion.ItemContent>
        </Accordion.Item>
        <Accordion.Item value="cancel">
          <Accordion.ItemTrigger>申請を取り消せますか</Accordion.ItemTrigger>
          <Accordion.ItemContent>承認の前であれば取り消せます。</Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>
      <Collapsible.Root>
        <Collapsible.Trigger>変更履歴</Collapsible.Trigger>
        <Collapsible.Content>変更はありません。</Collapsible.Content>
      </Collapsible.Root>
    </>
  );
}
```

`Collapsible.Root`

| 名前 | 標準 | 内容 |
|---|---|---|
| `open`・`defaultOpen` | `false` | 開いているか |
| `onOpenChange` | なし | 開閉したときに、`{ open }` を受け取る |
| `disabled` | `false` | 開閉できないようにする |

`Accordion.Root`

| 名前 | 標準 | 内容 |
|---|---|---|
| `value`・`defaultValue` | `[]` | 開いている項目の `value` の配列。1 つだけ開く場合も配列で渡す |
| `onValueChange` | なし | 開閉したときに、`{ value }` を受け取る |
| `multiple` | `false` | 複数の項目を同時に開けるようにする。標準では、ほかの項目を開くと閉じる |
| `disabled` | `false` | すべての項目を開閉できないようにする。1 つだけの場合は `Accordion.Item` に指定する |

閉じている内容も、ページ内検索の対象になる。見つかると自動で開く。詳しくは[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#開閉する表示)にある。

### 表示の切り替え

`SegmentGroup` は、項目を横に並べて 1 つを選択する。一覧とカードの切り替えや、短い選択肢が 2〜5 個の入力欄に使う。

```tsx
// src/view-switch.tsx
import { useState } from "hono/jsx";
import { SegmentGroup } from "@design-css/hono";

const views = [
  { label: "一覧", value: "list" },
  { label: "カード", value: "card" },
];

export function ViewSwitch() {
  const [view, setView] = useState("list");
  return (
    <SegmentGroup
      aria-label="表示"
      items={views}
      value={view}
      onChange={(event: Event) => setView((event.target as HTMLInputElement).value)}
    />
  );
}
```

props は `RadioGroup` と同じ（`orientation` と、項目の `description` はない）。`name` を指定すると、フォームで選択中の `value` を送信する。`size` は `xs`・`sm`・`md`（標準）・`lg` で、高さが同じ大きさの `Input` や `Button` とそろう。

`RadioGroup`・`Tabs`・`ToggleGroup` との使い分けは、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#選択する部品の使い分け)にある。

### オンとオフを切り替えるボタン

`Toggle` は、押すたびにオンとオフが切り替わるボタン。一覧の絞り込みや、文字の書式などに使う。

```tsx
// src/own-filter.tsx
import { useState } from "hono/jsx";
import { Toggle } from "@design-css/hono";

export function OwnFilter() {
  const [pressed, setPressed] = useState(false);
  return (
    <Toggle pressed={pressed} onPressedChange={(details) => setPressed(details.pressed)}>
      自分の申請
    </Toggle>
  );
}
```

| 名前 | 標準 | 内容 |
|---|---|---|
| `pressed`・`defaultPressed` | `false` | オンかどうか |
| `onPressedChange` | なし | 切り替えたときに、`{ pressed }` を受け取る |
| `label` | なし | アイコンだけを置く場合の名前。正方形のボタンになる |
| `size` | `md` | `xs`・`sm`・`md`・`lg` |

複数を並べる場合は `ToggleGroup` を使う。標準では 1 つだけがオンになり、もう一度押すとオフになる。

```tsx
// src/status-filter.tsx
import { ToggleGroup } from "@design-css/hono";

export function StatusFilter({ onChange }: { onChange: (statuses: string[]) => void }) {
  return (
    <ToggleGroup.Root
      aria-label="状態"
      multiple
      onValueChange={(details) => onChange(details.value)}
    >
      <ToggleGroup.Item value="waiting">承認待ち</ToggleGroup.Item>
      <ToggleGroup.Item value="returned">差し戻し</ToggleGroup.Item>
    </ToggleGroup.Root>
  );
}
```

`ToggleGroup.Root`

| 名前 | 標準 | 内容 |
|---|---|---|
| `value`・`defaultValue` | `[]` | オンの項目の `value` の配列。1 つだけの場合も配列で渡す |
| `onValueChange` | なし | 切り替えたときに、`{ value }` を受け取る |
| `multiple` | `false` | 複数の項目を同時にオンにできるようにする |
| `disabled` | `false` | すべての項目を押せなくする。1 つだけの場合は `ToggleGroup.Item` に指定する |
| `size` | `md` | `xs`・`sm`・`md`・`lg` |

オンになったことは、色と読み上げで伝わる。オンとオフで、ボタンの文字を変えない。フォームで値を送信する場合は、`Switch` か `Checkbox` を使う。

### 複数の入力欄の見出し

`Fieldset` は、住所や振込先のような、複数の入力欄を 1 つの見出しでまとめる。

```tsx
// src/billing-address.tsx
import { Field, Fieldset } from "@design-css/hono";

export function BillingAddress({ isSameAsCompany }: { isSameAsCompany: boolean }) {
  return (
    <Fieldset.Root disabled={isSameAsCompany}>
      <Fieldset.Legend>請求先</Fieldset.Legend>
      <Field.Root>
        <Field.Label>郵便番号</Field.Label>
        <Field.Input name="postalCode" />
      </Field.Root>
      <Field.Root>
        <Field.Label>住所</Field.Label>
        <Field.Input name="address" />
      </Field.Root>
    </Fieldset.Root>
  );
}
```

`disabled` を指定すると、中の入力欄とボタンがすべて無効になり、値を送信しない。中の入力欄に `disabled={false}` を指定しても、無効のままになる。

見出しの横の印、補足文、エラー文は、`Field` と同じ名前のパーツ（`RequiredIndicator`・`HelperText`・`ErrorText`）で表示する。`invalid` と `required` は表示だけを変え、中の入力欄には渡さない。

### 入力欄の前後の文字やボタン

`Affix` は、入力欄の枠の外に、単位・アイコン・ボタンを並べる。どの入力欄とも組み合わせられる。

```tsx
// src/closing-day.tsx
import { Affix, Field, NumberInput } from "@design-css/hono";

export const ClosingDay = () => (
  <Field.Root>
    <Field.Label>締め日</Field.Label>
    <Affix before="毎月" after="日">
      <NumberInput name="closingDay" min={1} max={31} />
    </Affix>
  </Field.Root>
);
```

| 名前 | 内容 |
|---|---|
| `before`・`after` | 入力欄の前と後ろに置くもの。文字は、読み上げで入力欄の説明になる |
| `size` | 文字の大きさ。中の入力欄の `size` と同じ値を指定する |

`Input` と `Textarea` は、`Field` の中と同じく `Field.Input` と `Field.Textarea` を使う。単体の `Input` と `Textarea` には、前後の文字の説明が付かない。`Field` を `disabled` にしても、前後に置いたボタンは無効にならないので、ボタンにも `disabled` を指定する。

アイコンだけを置いた場合は読み上げないので、意味は `Field.Label` にも書く。金額のように、数字の後ろに単位を 1 つ付けるだけなら、`NumberInput` の `unit` を使う。

### 時刻の入力

`TimeInput` は、時刻を文字で入力する。`930`・`9:30`・`9時半` のどれで入力しても、欄を離れると `09:30` になる。

```tsx
// src/start-time.tsx
import { useState } from "hono/jsx";
import { Field, TimeInput } from "@design-css/hono";

export function StartTime() {
  const [time, setTime] = useState("09:30");
  return (
    <Field.Root>
      <Field.Label>開始時刻</Field.Label>
      <TimeInput
        name="startTime"
        min="09:00"
        max="18:00"
        value={time}
        onValueChange={(details) => setTime(details.value)}
      />
    </Field.Root>
  );
}
```

値は `"09:30"` の形の文字列で、未入力は `""`。`min`・`max` の外の時刻も値として渡し、欄をエラーにする。受け付ける書き方と、日付と一緒に入力する方法は、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#時刻の入力)にある。

### おおよその値の選択

`Slider` は、つまみを動かして値を選択する。`value` に 2 つ渡すと、下限と上限を選択できる。

```tsx
// src/price-range.tsx
import { useState } from "hono/jsx";
import { Slider } from "@design-css/hono";

export function PriceRange({ onSearch }: { onSearch: (range: number[]) => void }) {
  const [range, setRange] = useState([20000, 80000]);
  return (
    <Slider
      label="価格帯"
      showValue
      max={100000}
      step={1000}
      marks={[0, 50000, 100000]}
      formatOptions={{ style: "currency", currency: "JPY" }}
      value={range}
      onValueChange={(details) => setRange(details.value)}
      onValueChangeEnd={(details) => onSearch(details.value)}
    />
  );
}
```

| 名前 | 標準 | 内容 |
|---|---|---|
| `value`・`defaultValue` | `[min]` | 値の配列。1 つの値は `[50]`、範囲は `[20, 80]` |
| `onValueChange` | なし | 動かしている間も、値が変わるたびに `{ value }` を受け取る |
| `onValueChangeEnd` | なし | 動かし終わったときに `{ value }` を受け取る。検索や保存に使う |
| `min`・`max`・`step` | `0`・`100`・`1` | 選択できる値 |
| `label`・`showValue` | なし | 線の上の名前と、今の値。`Field` の中では、名前に `Field.Label` を使う |
| `marks` | なし | 目盛りの値の配列。文字を変える場合は `{ value, label }` を渡す |
| `formatOptions` | なし | 数字の形。`Intl.NumberFormat` に渡す。読み上げにも使う |
| `name` | なし | フォームで送信する名前。範囲は、同じ名前で下限と上限を順に送信する |

正確な数字が必要な場合は `NumberInput` を使う。

### 自由に入力するタグ

`TagsInput` は、入力した文字を Enter でタグにする。候補から選択する場合は `Combobox` を使う。

```tsx
// src/keywords.tsx
import { useState } from "hono/jsx";
import { Field, TagsInput } from "@design-css/hono";

export function Keywords() {
  const [keywords, setKeywords] = useState(["請求書"]);
  return (
    <Field.Root>
      <Field.Label>キーワード</Field.Label>
      <TagsInput
        name="keywords"
        max={10}
        value={keywords}
        onValueChange={(details) => setKeywords(details.value)}
      />
    </Field.Root>
  );
}
```

`name` を指定すると、タグの数だけ同じ名前で送信する。`max` は追加できる数。追加と削除の詳しい動作は、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#タグの入力)にある。

### 認証コードの入力

`PinInput` は、SMS やメールで届いた認証コードを、1 桁ずつのマスで入力する。

```tsx
// src/verification-code.tsx
import { Field, PinInput } from "@design-css/hono";

export const VerificationCode = ({ onVerify }: { onVerify: (code: string) => void }) => (
  <Field.Root required>
    <Field.Label>認証コード</Field.Label>
    <PinInput name="code" onValueComplete={(details) => onVerify(details.value)} />
  </Field.Root>
);
```

| 名前 | 標準 | 内容 |
|---|---|---|
| `length` | `6` | 桁数 |
| `value`・`defaultValue`・`onValueChange` | `""` | 入力した文字。`onValueChange` は `{ value }` を受け取る |
| `onValueComplete` | なし | すべての桁を入力したときに、`{ value }` を受け取る |
| `type` | `numeric` | `numeric` は数字だけ、`alphanumeric` は英数字 |
| `mask` | `false` | 入力した文字を ● で表示する |

全角の数字は半角にし、受け付けない文字は無視する。貼り付けと、SMS の自動入力に対応する。自動入力が不要な場合は、`autocomplete="off"` を指定する。

### リンク先の情報の表示

`HoverCard` は、リンクにマウスを乗せるか、キーボードでフォーカスすると、詳しい情報を表示する。中にリンクやボタンも置ける。

```tsx
// src/member-link.tsx
import { Avatar, HoverCard, Link } from "@design-css/hono";

type Member = { name: string; team: string; url: string };

export function MemberLink({ member }: { member: Member }) {
  return (
    <HoverCard.Root positioning={{ placement: "bottom-start" }}>
      <HoverCard.Trigger asChild>
        <Link href={member.url}>{member.name}</Link>
      </HoverCard.Trigger>
      <HoverCard.Content>
        <Avatar name={member.name} />
        <p>{member.team}</p>
      </HoverCard.Content>
    </HoverCard.Root>
  );
}
```

**タッチでは表示されない。** リンク先の画面でも確認できる情報だけを置く。`Tooltip`・`Popover` との使い分けは、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#tooltippopoverhovercard-の使い分け)にある。

### コマンドパレット

`Command` は、操作やページを検索して実行する一覧。`Dialog` の中に置き、`useHotkey` でキーから開く。

```tsx
// src/command-palette.tsx
import { useState } from "hono/jsx";
import { Command, Dialog } from "@design-css/hono";
import { useHotkey } from "@design-css/hono/functions";

const items = [
  { label: "経費を申請", value: "/expenses/new", group: "操作", keys: ["⌘", "N"] },
  { label: "申請一覧", value: "/expenses", group: "ページ" },
  { label: "取引先", value: "/clients", group: "ページ" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  useHotkey("mod+k", () => setOpen(true));
  return (
    <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)} unmountOnExit>
      <Dialog.Content aria-label="コマンド">
        <Command
          items={items}
          placeholder="操作やページを検索"
          onSelect={({ value }) => {
            setOpen(false);
            location.href = value;
          }}
        />
      </Dialog.Content>
    </Dialog.Root>
  );
}
```

検索の対象を増やす方法、サーバーでの検索、項目をリンクにする書き方は、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#コマンドパレットの検索と項目)にある。

### 画面全体の枠

`AppShell` は、左のメニュー、本文、右の欄を横に並べ、それぞれの `AppShell.Body` の中だけをスクロールする。

`sidebarDrawer` を指定すると、幅が 48rem 未満の画面ではメニューを隠し、ボタンを押したときに左から開く。指定しない場合は、狭い画面でも横に並べる。

```tsx
// src/app-layout.tsx
import type { Child } from "hono/jsx";
import { AppShell, Icon, IconButton, Sidebar } from "@design-css/hono";

export function AppLayout({ children }: { children: Child }) {
  return (
    <AppShell.Root sidebarDrawer>
      <AppShell.Sidebar>
        <AppShell.Header>サンプル商事</AppShell.Header>
        <AppShell.Body>
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="/invoices">
                  <Sidebar.MenuLabel>請求書</Sidebar.MenuLabel>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Group>
          </Sidebar.Content>
        </AppShell.Body>
      </AppShell.Sidebar>
      <AppShell.Main>
        <AppShell.Header>
          <AppShell.SidebarTrigger asChild>
            <IconButton label="メニューを開く">
              <Icon>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </Icon>
            </IconButton>
          </AppShell.SidebarTrigger>
        </AppShell.Header>
        <AppShell.Body>{children}</AppShell.Body>
      </AppShell.Main>
    </AppShell.Root>
  );
}
```

- メニューは 1 か所に書く。画面の幅が変わっても、開いているグループやスクロールの位置が残る
- 中のリンクを押すと閉じる。リンク以外で閉じる場合は、`AppShell.SidebarCloseTrigger` を使う

開閉の状態の指定と、広い画面でメニューを隠す書き方は、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#左のメニューの開閉)にある。

### 領域の分割

`Splitter` は、領域を分割し、境界をドラッグして大きさを変えられるようにする。領域は、左（上）から順に `panels` に書く。

```tsx
// src/invoice-view.tsx
import { Splitter } from "@design-css/hono";

export function InvoiceView() {
  return (
    <div style={{ height: "30rem" }}>
      <Splitter.Root
        panels={[
          { id: "list", minSize: 20 },
          { id: "detail", minSize: 40 },
        ]}
        defaultSize={[30, 70]}
      >
        <Splitter.Panel id="list">請求書の一覧</Splitter.Panel>
        <Splitter.ResizeTrigger id="list:detail" aria-label="一覧の幅">
          <Splitter.ResizeTriggerIndicator />
        </Splitter.ResizeTrigger>
        <Splitter.Panel id="detail">請求書の詳細</Splitter.Panel>
      </Splitter.Root>
    </div>
  );
}
```

- 大きさは、数値なら全体に対する割合（%）。`"240px"` や `"20rem"` も指定できる
- 高さは親に合わせるので、親の要素に高さを指定する
- 余白とスクロールは、`Panel` の中に置いた要素に付ける
- 上下に分割する場合は、`orientation="vertical"` を指定する

大きさの保存と、領域を隠す書き方は、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#領域の大きさの保存と非表示)にある。

### 階層の表示

`TreeView` は、フォルダや勘定科目などの階層を、開閉しながら選択する。

```tsx
// src/account-tree.tsx
import { useState } from "hono/jsx";
import { TreeView } from "@design-css/hono";

const items = [
  {
    label: "経費",
    value: "expense",
    children: [
      { label: "旅費交通費", value: "travel" },
      { label: "消耗品費", value: "supplies" },
    ],
  },
  { label: "廃止した科目", value: "old", disabled: true },
];

export function AccountTree() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <TreeView
      items={items}
      aria-label="勘定科目"
      defaultExpandedValue={["expense"]}
      selectedValue={selected}
      onSelectionChange={({ selectedValue }) => setSelected(selectedValue)}
    />
  );
}
```

- 複数選択する場合は、`selectionMode="multiple"` を指定する
- `children` に空の配列を渡した項目も、開閉できる。`loadChildren` を渡すと、開いたときに読み込める

読み込み、項目をリンクにする書き方、名前の変更（`createTreeCollection` でデータを作り、`TreeView.Root` から組み立てる）は、[使い方の詳細](https://github.com/ashunar0/design-css/blob/main/docs/guide.md#階層の表示の読み込みと組み立て)にある。

### 通知

`Toaster` をアプリに 1 つだけ置き、`toaster` の関数で表示する。`Toaster` がないと、何も表示されない。

```tsx
// src/save-button.tsx
import { Button, Toaster, toaster } from "@design-css/hono";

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

### Dialog のフォーカスと中身の扱い

`Dialog.Root` に指定する。`Drawer.Root` も同じ。

| 名前 | 標準 | 内容 |
|---|---|---|
| `initialFocusTo` | 最初の操作できる要素。`role="alertdialog"` では閉じるボタン | 開いたときにフォーカスを移す要素の ref |
| `returnFocusTo` | なし | 閉じたときに、開いたボタンがなくなっているか無効になっている場合に、フォーカスを移す要素の ref。保存や削除で、開いたボタンのある行が消える画面で指定する |
| `unmountOnExit` | `false` | 閉じている間は中身を描画しない。開くたびに、入力欄が最初の値に戻る |

```tsx
// src/edit-office.tsx
import { useRef } from "hono/jsx";
import { Button, Dialog, Input } from "@design-css/hono";

export function Offices() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <h1 ref={headingRef} tabindex={-1}>拠点</h1>
      <Dialog.Root initialFocusTo={inputRef} returnFocusTo={headingRef} unmountOnExit>
        <Dialog.Trigger asChild>
          <Button>編集</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.CloseButton />
          <Dialog.Title>拠点の編集</Dialog.Title>
          <Dialog.Body>
            <Input ref={inputRef} aria-label="拠点名" defaultValue="東京本社" />
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
```

見出しのように、標準ではフォーカスできない要素を渡す場合は、`tabindex={-1}` を付ける。

### Drawer

画面の端から開くパネル。スマートフォンの目次や、一覧を見ながらの入力に使う。要素の名前と props は `Dialog` と同じ。違いは次の 2 つ。

- `Drawer.Root` の `placement` で、開く位置を `"right"`（標準）・`"left"`・`"bottom"` から指定する。左右は画面の高さいっぱい、下は中身の高さに合わせて表示する
- `Drawer.Body` を使うと、見出しと `Drawer.Footer` を残して、`Drawer.Body` の中だけがスクロールする

```tsx
// src/contents-drawer.tsx
import { Button, Drawer, Sidebar } from "@design-css/hono";

type Props = { pages: { href: string; title: string }[]; current: string };

export function ContentsDrawer({ pages, current }: Props) {
  return (
    <Drawer.Root placement="left">
      <Drawer.Trigger asChild>
        <Button variant="outline">目次</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>目次</Drawer.Title>
        <Drawer.Body>
          <Sidebar.Content aria-label="目次">
            <Sidebar.Group>
              {pages.map(({ href, title }) => (
                <Sidebar.MenuItem key={href}>
                  <Drawer.CloseTrigger asChild>
                    <Sidebar.MenuButton href={href} current={href === current}>
                      {title}
                    </Sidebar.MenuButton>
                  </Drawer.CloseTrigger>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Group>
          </Sidebar.Content>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}
```

- リンクを `Drawer.CloseTrigger asChild` で囲むと、押したときに閉じる
- 左右の幅は `24rem`。変える場合は、`Drawer.Content` の `className` に `w-120` などを指定する。狭い画面では、背面が 56px 見える幅に縮む
- フォームにする場合は、`Drawer.Body` と `Drawer.Footer` を 1 つの `<form>` で囲む

### 複数のボタンでの Popover の共用

一覧の行ごとに `Popover` を置かず、1 つだけを押したボタンの近くに表示する場合は、`Popover.Trigger` を置かずに、`Popover.Root` の `anchor` に押したボタンを渡す。要素のほか、ref も渡せる。閉じると、フォーカスはそのボタンに戻る。

```tsx
// src/reactions.tsx
import { signal } from "hono/jsx/signal";
import { Button, Popover } from "@design-css/hono";

export function Reactions({ messages }: { messages: string[] }) {
  const anchor = signal<HTMLElement | null>(null);
  return (
    <>
      {messages.map((message) => (
        <Button key={message} onClick={(event) => (anchor.value = event.currentTarget as HTMLElement)}>
          {message}にリアクション
        </Button>
      ))}
      {anchor.value && (
        <Popover.Root open onOpenChange={({ open }) => !open && (anchor.value = null)} anchor={anchor}>
          <Popover.Content aria-label="リアクションの選択">
            <Button onClick={() => (anchor.value = null)}>確認済み</Button>
          </Popover.Content>
        </Popover.Root>
      )}
    </>
  );
}
```

### ほかのライブラリの入力欄

ほかのライブラリが描画する `<input>` に `data-scope="input"` と `data-part="root"` を付けると、`Input` と同じ見た目になる。

```tsx
// src/emoji-search.tsx
export function EmojiSearch() {
  // ライブラリのコンポーネントにも、同じ属性を渡す
  return <input type="search" aria-label="絵文字を検索" data-scope="input" data-part="root" data-size="sm" />;
}
```

- `<input>` を囲む要素ではなく、`<input>` 自体に付ける。囲む要素に付けると、フォーカスの枠が表示されない
- 大きさは `data-size`（`xs`・`sm`・`md`・`lg`）、エラーは `aria-invalid="true"`、下線だけの形は `data-flushed=""` で指定する
- 変わるのは見た目だけ。`Field` のラベルやエラー文とは結び付かない
- `styles.css` ではなく、`base.css` とコンポーネントごとの CSS を読み込んでいる場合は、`@design-css/styles/input.css` も読み込む
- この属性を変更する場合は、互換性のない変更として、バージョンの 2 番目の数字を上げる（0.1.x → 0.2.0）

## 関数

`@design-css/hono/functions` には、コンポーネントを使わない画面でも使える関数と hooks がある。

```tsx
// src/copy-button.tsx
import { computed } from "hono/jsx/signal";
import { Button } from "@design-css/hono";
import { useCopy } from "@design-css/hono/functions";

const labels = { idle: "コピー", copied: "コピー済み", failed: "コピーできませんでした" };

export function CopyButton({ text }: { text: string }) {
  const { state, copy } = useCopy();
  return <Button onClick={() => copy(text)}>{computed(() => labels[state.value])}</Button>;
}
```

| 書き方 | 用途 | 戻り値 |
|---|---|---|
| `isComposing(event)` | 日本語入力の変換中の判定。`onKeyDown` のイベントを渡す | 変換中なら `true` |
| `focusFirstInvalid(container)` | エラーのある欄へのフォーカスの移動。`<form>` など、欄を囲む要素を渡す。`aria-invalid="true"` の付いた最初の欄に移る。エラーの状態を更新した直後に呼べる | なし |
| `useCopy(timeout?)` | クリップボードへのコピー。`timeout` は、結果を表示する時間（ミリ秒）。標準は `1500` | `{ state, copy }`。`state` は `"idle"`・`"copied"`・`"failed"` の signal。`copy(text)` は、コピーできたかどうかを Promise で返す |
| `useSubmitGuard()` | 二重送信の防止。`run(処理)` の処理が終わるまで、次の `run` を無視する | `{ isPending, run }`。`isPending` は signal。`run` は、処理の結果を Promise で返す。無視した場合は `undefined` |
| `useLeaveWarning(isDirty)` | 保存していない変更の警告。`isDirty` が `true` の間、ページを離れる前に確認を表示する。`isDirty` は signal で渡す | 警告を解除する関数。保存した直後に `location` で移動する場合は、移動の前に呼ぶ |
| `readStorage(area, key)` | `localStorage`・`sessionStorage` の読み取り。`area` は `"local"` か `"session"` | 文字列。値がない場合と、使えない場合は `null` |
| `writeStorage(area, key, value)` | 同じ場所への保存。`value` は文字列。`null` を渡すと削除する | 保存できたかどうか（`true`・`false`） |
| `useCurrentHeading(find, options?)` | 表示中の見出しの取得。`find` は、見出しの要素を上から順に返す関数 | 見出しの要素の signal。見出しがない場合は `undefined` |
| `useVisible(ref, isWatching, onVisible, options?)` | 要素が画面に近づいたことの検知。一覧の続きの読み込みに使う。読み込み中と失敗したあとは、`isWatching` を `false` にする。`isWatching` は signal で渡す | なし |
| `useHotkey(keys, run)` | キーボードショートカット。`keys` は `"mod+k"`・`"mod+shift+p"`・`"/"` など。`mod` は、Mac では ⌘、ほかでは Ctrl | なし |

`options` には、次の値を指定できる。

| 関数 | 名前 | 標準 | 内容 |
|---|---|---|---|
| `useVisible` | `root` | ページ全体 | スクロールする要素の ref。一覧だけがスクロールする場合は必ず指定する。指定しないと、`margin` が無視される |
| | `margin` | `800` | 画面に入る何 px 手前で `onVisible` を呼ぶか |
| `useCurrentHeading` | `root` | ページ全体 | スクロールする要素の ref |
| | `line` | `96` | 上端から何 px までに来た見出しを、表示中とみなすか。固定したヘッダーの高さより大きくする |
| | `key` | なし | ページの内容が変わったときに変わる値の signal。変わると、見出しを探し直す |

```tsx
// src/message-list.tsx
import { useRef } from "hono/jsx";
import type { ReadonlySignal } from "hono/jsx/signal";
import { useVisible } from "@design-css/hono/functions";

type Props = { messages: ReadonlySignal<string[]>; canLoad: ReadonlySignal<boolean>; loadNext: () => void };

export function MessageList({ messages, canLoad, loadNext }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  // canLoad は、続きがあり、読み込み中でも失敗したあとでもないときに true にする
  useVisible(endRef, canLoad, loadNext, { root: scrollRef, margin: 400 });
  return (
    <div ref={scrollRef} style={{ height: "20rem", overflow: "auto" }}>
      {messages.value.map((message) => (
        <p key={message}>{message}</p>
      ))}
      <div ref={endRef} />
    </div>
  );
}
```

### hooks を使わない関数

コンポーネントの外で使う場合は、同じ場所から次の関数を読み込む。`root`・`margin`・`line` の意味と標準の値は hooks と同じ。`root` には、ref ではなく要素を渡す。

| 書き方 | 用途 | 戻り値 |
|---|---|---|
| `createCopy(onChange, timeout?)` | クリップボードへのコピー。`onChange` に `"idle"`・`"copied"`・`"failed"` を渡す。`timeout` は、結果を表示する時間（ミリ秒）。標準は `1500` | `{ copy, dispose }`。`copy(text)` は、コピーできたかどうかを Promise で返す。画面から消すときに `dispose()` を呼ぶ |
| `createSubmitGuard(onChange)` | 二重送信の防止。始まりと終わりに、`onChange` に `true`・`false` を渡す | `run`。`run(処理)` は、処理の結果を Promise で返す。前の処理が終わる前に呼ぶと、実行せずに `undefined` を返す |
| `warnBeforeLeave()` | 保存していない変更の警告。呼んでから解除するまで、ページを離れる前に確認を表示する | 解除する関数 |
| `trackHeading(headings, onChange, { root, line }?)` | 表示中の見出しの取得。`headings` は、見出しの要素を上から順に並べた配列。変わるたびに、`onChange` に見出しの要素を渡す | 終了する関数 |
| `watchVisible(element, onVisible, { root, margin }?)` | 要素が画面に近づいたことの検知。見えている間は 1 回だけ呼ぶ。続きを読み込んだら、終了して呼び直す | 終了する関数 |
| `onHotkey(keys, run)` | キーボードショートカット。`keys` は `"mod+k"`・`"mod+shift+p"`・`"/"` など。`mod` は、Mac では ⌘、ほかでは Ctrl | 解除する関数 |

## 注意点

- Dialog と Drawer は `<form>` の外に置く。中に置くと、Dialog や Drawer の中の入力欄で Enter を押したときに、外側のフォームが送信される
- `Field.ErrorText` は、`{error && <Field.ErrorText>…}` のように条件を付けず、常に置く。エラーがない間は表示されない。エラーと同時に追加すると、Safari で読み上げられない
- リセットボタンのあるフォームで、`Checkbox`・`Switch`・`RadioGroup` の値をアプリの状態で持つ場合は、リセットするときに状態も戻す。戻さないと、表示が変わらない
- jsdom では、Dialog・Drawer・Select などを開く操作のテストはできない。`showModal` や `showPopover` がないため、ブラウザでテストする
- 中で Zag.js 1.49.2 を使っている。アプリでも Zag.js を使う場合は、同じバージョンにそろえる。違うと 2 つ入り、重なった一覧を Esc で閉じる順番などが正しく動かないおそれがある
- 条件によって消えるコンポーネントと同じ種類のものを並べる場合は、すべてに `key` を付ける。付けないと、消えたコンポーネントの状態が次のものに引き継がれる
- `hono/jsx/signal` は Hono の実験的な機能なので、Hono を更新するときは動作を確認する

## ライセンス

MIT。アイコンの形は [Lucide](https://lucide.dev) のもので、ISC License と MIT License（[THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES)）。
