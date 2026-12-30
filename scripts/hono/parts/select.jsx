// Select の見本
import { Button, Dialog, Field, Select, createListCollection } from "ui";
import { classes, readOnly, useSignal, useState } from "lib";

const fruits = [
  { label: "りんご", value: "apple" },
  { label: "みかん", value: "orange" },
  { label: "ぶどう", value: "grape", disabled: true },
  { label: "もも", value: "peach" },
  { label: "Banana", value: "banana" },
  { label: "Blueberry", value: "blueberry" },
];
const collection = createListCollection({ items: fruits });
const names = ["東京", "大阪", "名古屋"];

/** 組み立てる書き方。短い書き方と同じ形 */
const Composed = ({ label, items = collection, placeholder, clearable, children, ...props }) => (
  <Select.Root collection={items} {...props}>
    <Select.Control>
      <Select.Trigger aria-label={label}>
        <Select.ValueText placeholder={placeholder} />
        <Select.Indicator />
      </Select.Trigger>
      {clearable && <Select.ClearTrigger />}
    </Select.Control>
    <Select.Content>
      {items.items.map((item) => (
        <Select.Item key={item.value} item={item}>
          <Select.ItemText>{item.label}</Select.ItemText>
          <Select.ItemIndicator />
        </Select.Item>
      ))}
    </Select.Content>
    <Select.HiddenSelect />
    {children}
  </Select.Root>
);

const Display = () => (
  <div>
    <Select aria-label="短い" items={names} placeholder="選択してください" />
    <Select
      aria-label="選択済み"
      items={fruits}
      defaultValue="orange"
      clearable
      size="sm"
      name="fruit"
      id="fruit"
      {...classes("wide")}
      style={{ width: 200 }}
    />
    <Select aria-label="無効" items={names} disabled />
    <Select aria-label="読み取り専用" items={names} defaultValue="大阪" {...readOnly(true)} />
    <Select aria-label="エラー" items={names} invalid required />
    <Composed label="複数" multiple defaultValue={["apple", "peach"]} name="fruits" />
    <Select.Root collection={collection} lazyMount>
      <Select.Label>ラベル</Select.Label>
      <Select.Control>
        <Select.Trigger asChild>
          <Button {...classes("custom")}>
            <Select.ValueText>固定の文字</Select.ValueText>
          </Button>
        </Select.Trigger>
      </Select.Control>
      <Select.Content>描かれない</Select.Content>
    </Select.Root>
    <Select.Root collection={collection}>
      <Select.Control>
        <Select.Trigger aria-label="グループ" aria-describedby="note">
          <Select.ValueText />
        </Select.Trigger>
      </Select.Control>
      <Select.Content>
        <Select.ItemGroup id="domestic">
          <Select.ItemGroupLabel>国産</Select.ItemGroupLabel>
          <Select.Item item={fruits[0]}>
            <Select.ItemText>りんご</Select.ItemText>
          </Select.Item>
        </Select.ItemGroup>
        <Select.ItemGroup>
          <Select.ItemGroupLabel>輸入</Select.ItemGroupLabel>
          <Select.Item item={fruits[4]}>
            <Select.ItemText>Banana</Select.ItemText>
          </Select.Item>
        </Select.ItemGroup>
      </Select.Content>
    </Select.Root>
    <Field.Root required invalid>
      <Field.Label>果物</Field.Label>
      <Select items={names} name="field" />
      <Field.HelperText>補足文</Field.HelperText>
      <Field.ErrorText>選択してください</Field.ErrorText>
    </Field.Root>
    <Field.Root disabled>
      <Field.Label>無効な欄</Field.Label>
      <Select items={names} />
    </Field.Root>
    <Field.Root {...readOnly(true)}>
      <Field.Label>変更できない欄</Field.Label>
      <Select items={names} defaultValue="東京" />
    </Field.Root>
  </div>
);

/** 左に短い書き方、右に組み立てる書き方 */
const Pairs = () => (
  <main>
    {[
      ["標準", {}],
      ["設定あり", { clearable: true, placeholder: "選択", size: "lg", name: "pair" }],
    ].map(([name, props]) => (
      <div key={name} data-pair={name}>
        <div>
          <Select
            aria-label={name}
            items={fruits}
            defaultValue={props.clearable && "peach"}
            {...props}
          />
        </div>
        <div>
          <Composed label={name} defaultValue={props.clearable && ["peach"]} {...props} />
        </div>
      </div>
    ))}
  </main>
);

function Form() {
  const [value, setValue] = useSignal(null);
  const [calls, setCalls] = useState(0);
  const [count, setCount] = useState(0);
  const [sent, setSent] = useState("");
  const [log, setLog] = useState([]);
  return (
    <form
      style={{ padding: 200 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new URLSearchParams(new FormData(event.currentTarget)).toString());
      }}
    >
      <Select
        aria-label="任せる"
        name="own"
        items={fruits}
        placeholder="未選択"
        clearable
        onOpenChange={({ open }) => setLog((all) => [...all, open ? "開" : "閉"])}
      />
      <Select aria-label="最初の値" name="initial" items={fruits} defaultValue="orange" />
      <Select
        aria-label="値を持つ"
        name="held"
        items={fruits}
        value={value}
        onValueChange={(details) => setValue(details.value)}
        placeholder="未選択"
      />
      <Select
        aria-label="断る"
        name="refused"
        items={fruits}
        value="apple"
        onValueChange={() => setCalls((count) => count + 1)}
      />
      <Composed
        label="複数"
        name="many"
        multiple
        defaultValue={["peach", "apple"]}
        placeholder="未選択"
      />
      <Button onClick={() => setValue("peach")}>ももにする</Button>
      <Button onClick={() => setCount(count + 1)}>描き直し {count}</Button>
      <Button type="submit">送信</Button>
      <Button type="reset">リセット</Button>
      <output data-testid="held">{String(value)}</output>
      <output data-testid="calls">{calls}</output>
      <output data-testid="sent">{sent}</output>
      <output data-testid="log">{log.join("")}</output>
    </form>
  );
}

/** 選択肢の増減 */
function Items() {
  const [items, setItems] = useState(names);
  const [sent, setSent] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new URLSearchParams(new FormData(event.currentTarget)).toString());
      }}
    >
      <Select aria-label="増減" name="city" items={items} placeholder="未選択" />
      <Select
        aria-label="あとから届く"
        name="late"
        items={items.length > 3 ? items : []}
        defaultValue="福岡"
      />
      <Button onClick={() => setItems(["札幌", ...names, "福岡"])}>増やす</Button>
      <Button onClick={() => setItems(["大阪"])}>減らす</Button>
      <Button onClick={() => setItems([])}>なくす</Button>
      <Button type="submit">送信</Button>
      <output data-testid="sent">{sent}</output>
    </form>
  );
}

/** Field の中、Dialog の中、選択して Dialog を開くもの、開いている間だけ描く Dialog の後ろにあるもの */
function Places() {
  const [invalid, setInvalid] = useSignal(false);
  const [inner, setInner] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [shown, setShown] = useState(false);
  return (
    <main>
      <Field.Root invalid={invalid}>
        <Field.Label>配送先</Field.Label>
        <Select
          items={names}
          placeholder="未選択"
          onValueChange={({ value }) => setInvalid(value === "大阪")}
        />
        <Field.ErrorText>大阪には配送できません</Field.ErrorText>
      </Field.Root>
      <Select
        aria-label="操作"
        items={["編集", "削除"]}
        placeholder="操作を選択"
        onValueChange={({ value }) => setChosen(value)}
      />
      <Dialog.Root open={chosen !== null} onOpenChange={({ open }) => !open && setChosen(null)}>
        <Dialog.Content>
          <Dialog.Title>確認</Dialog.Title>
          <Dialog.Footer>
            <Button onClick={() => setChosen(null)}>やめる</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
      <Dialog.Root open={inner} onOpenChange={({ open }) => setInner(open)}>
        <Dialog.Trigger asChild>
          <Button>Dialog を開く</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>編集</Dialog.Title>
          <Dialog.Body>
            <Select aria-label="中" items={names} placeholder="未選択" />
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
      <Button onClick={() => setShown(true)}>描いて開く</Button>
      {shown && (
        <Dialog.Root open onOpenChange={({ open }) => setShown(open)}>
          <Dialog.Content>
            <Dialog.Title>一時的</Dialog.Title>
            <Dialog.Body>
              <Select aria-label="一時" items={names} placeholder="未選択" />
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Root>
      )}
      <Select aria-label="後ろ" items={names} placeholder="未選択" />
    </main>
  );
}

const many = Array.from({ length: 60 }, (_, index) => ({
  label: `項目 ${index + 1}`,
  value: `v${index + 1}`,
}));
/** 位置とスクロール、描かない指定 */
const Layers = () => (
  <main style={{ padding: 300 }}>
    <Select aria-label="長い一覧" items={many} placeholder="未選択" />
    <Composed label="閉じると消す" lazyMount unmountOnExit placeholder="未選択" />
    <Composed label="初めて開くまで描かない" lazyMount placeholder="未選択" />
  </main>
);

/** <form action>。React は、送信が終わるとフォームをリセットする */
function Action() {
  const [count, setCount] = useState(0);
  return (
    <form
      action={async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        setCount((count) => count + 1);
      }}
    >
      <Select aria-label="任せる" name="own" items={names} defaultValue="東京" />
      <Button type="submit">送信</Button>
      <output data-testid="count">{count}</output>
    </form>
  );
}

export const markup = { Display, Pairs, Form, Items };
export const scenes = { Places, Layers, Action };
