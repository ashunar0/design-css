// Select の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Dialog } from "#ui/dialog";
import { Field } from "#ui/field";
import { createListCollection, Select } from "#ui/select";
import { Form, readOnly } from "../field/form";

const fruits = [
  { label: "りんご", value: "apple" },
  { label: "みかん", value: "orange" },
  { label: "もも", value: "peach" },
];
const cities = ["東京", "大阪", "名古屋"];

/** 値を任せる Select。送信とリセットもできる */
export const Basic = () => (
  <Form>
    <Select
      aria-label="果物"
      name="fruit"
      items={fruits}
      defaultValue="orange"
      placeholder="未選択"
    />
  </Form>
);

export function Controlled() {
  const [value, setValue] = useState("apple");
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Select
        aria-label="使う側が持つ"
        items={fruits}
        value={value}
        onValueChange={(details) => setValue(details.value)}
      />
      <button type="button" onClick={() => setValue("peach")}>
        ももに変更
      </button>
      <Select
        aria-label="断る"
        items={fruits}
        value="apple"
        onValueChange={() => setCalls((count) => count + 1)}
      />
      <output>{`${value} ${calls}`}</output>
    </div>
  );
}

/** 解除できる欄と、できない欄。どちらも、届いた値を記録する */
export function Clearable() {
  const [log, setLog] = useState([]);
  const add =
    (name) =>
    ({ value }) =>
      setLog((all) => [...all, `${name}:${value}`]);
  return (
    <form>
      <Select
        aria-label="解除できる"
        items={fruits}
        defaultValue="apple"
        clearable
        placeholder="未選択"
        onValueChange={add("できる")}
      />
      <Select
        aria-label="解除できない"
        items={fruits}
        placeholder="未選択"
        onValueChange={add("できない")}
      />
      <button type="reset">リセット</button>
      <output>{log.join(" ")}</output>
    </form>
  );
}

const collection = createListCollection({ items: fruits });
export const Multiple = () => (
  <Form>
    <Select.Root collection={collection} multiple defaultValue={["apple"]} name="fruits">
      <Select.Control>
        <Select.Trigger aria-label="果物">
          <Select.ValueText />
        </Select.Trigger>
      </Select.Control>
      <Select.Content>
        {collection.items.map((item) => (
          <Select.Item key={item.value} item={item}>
            <Select.ItemText>{item.label}</Select.ItemText>
          </Select.Item>
        ))}
      </Select.Content>
      <Select.HiddenSelect />
    </Select.Root>
  </Form>
);

/** <form action>。React は、送信が終わるとフォームをリセットする */
export function Action() {
  const [count, setCount] = useState(0);
  return (
    <form
      action={async () => {
        await Promise.resolve();
        setCount((count) => count + 1);
      }}
    >
      <Select aria-label="都市" name="city" items={cities} defaultValue="東京" />
      <button type="submit">送信</button>
      <output>{count}</output>
    </form>
  );
}

export function Items() {
  const [items, setItems] = useState(cities);
  return (
    <form>
      <Select aria-label="増減" name="city" items={items} defaultValue="大阪" />
      <button type="button" onClick={() => setItems(["札幌", ...cities])}>
        増やす
      </button>
      <button type="button" onClick={() => setItems(["大阪"])}>
        減らす
      </button>
    </form>
  );
}

/** 選択肢が、あとから届く */
export function Late() {
  const [items, setItems] = useState([]);
  return (
    <form>
      <Select aria-label="都市" name="city" items={items} defaultValue="大阪" />
      <button type="button" onClick={() => setItems(cities)}>
        受け取る
      </button>
      <button type="button" onClick={() => setItems([])}>
        空にする
      </button>
    </form>
  );
}

const DialogWith = ({ title, children, ...props }) => (
  <Dialog.Root {...props}>
    <Dialog.Content>
      <Dialog.Title>{title}</Dialog.Title>
      <Dialog.Body>{children}</Dialog.Body>
    </Dialog.Content>
  </Dialog.Root>
);

/** 開いている間だけ Dialog を描く */
export function InDialog() {
  const [isShown, setShown] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setShown(true)}>
        編集
      </button>
      {isShown && (
        <DialogWith title="編集" open onOpenChange={({ open }) => setShown(open)}>
          <Select aria-label="中" items={cities} />
        </DialogWith>
      )}
      <Select aria-label="後ろ" items={cities} />
    </div>
  );
}

/** 選択すると Dialog を開く */
export function OpensDialog() {
  const [chosen, setChosen] = useState(null);
  return (
    <div>
      <Select
        aria-label="操作"
        items={["編集", "削除"]}
        onValueChange={({ value }) => setChosen(value)}
      />
      <DialogWith
        title="確認"
        open={chosen !== null}
        onOpenChange={({ open }) => !open && setChosen(null)}
      >
        <button type="button" onClick={() => setChosen(null)}>
          キャンセル
        </button>
      </DialogWith>
    </div>
  );
}

export const Labeled = () => (
  <div>
    <Field.Root>
      <Field.Label>配送先</Field.Label>
      <Select items={cities} />
    </Field.Root>
    <Select aria-label="固定" items={cities} defaultValue="大阪" {...readOnly(true)} />
  </div>
);
