// Combobox の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Combobox, useComboboxCollection } from "#ui/combobox";
import { Dialog } from "#ui/dialog";
import { Field } from "#ui/field";
import { Form, readOnly } from "../field/form";

export const people = [
  { label: "佐藤", value: "sato", kana: "さとう" },
  { label: "鈴木", value: "suzuki", kana: "すずき" },
  { label: "Tanaka", value: "tanaka", kana: "たなか" },
  { label: "伊藤", value: "ito", kana: "いとう" },
];
export const Person = (props) => (
  <Combobox aria-label="氏名" items={people} keywords={(person) => person.kana} {...props} />
);

export const Basic = () => (
  <div style={{ padding: 60 }}>
    <Person />
    <button type="button">次</button>
  </div>
);

/** 使う側が値を持つ欄と、変更を断る欄。届いた値を記録する */
export function Controlled() {
  const [value, setValue] = useState("sato");
  const [log, setLog] = useState("");
  return (
    <div>
      <Person
        clearable
        value={value}
        onValueChange={(details) => {
          setValue(details.value);
          setLog((all) => `${all}[${details.value}]`);
        }}
      />
      <button type="button" onClick={() => setValue("ito")}>
        伊藤に変更
      </button>
      <Person aria-label="断る" value="sato" />
      <output>{log}</output>
    </div>
  );
}

/** 組み立てる書き方。複数選択と、候補にない文字を許可する欄で使う */
export function Composed({ label = "氏名", tags, clearable, ...props }) {
  const users = useComboboxCollection({ items: people, keywords: (person) => person.kana });
  return (
    <Combobox.Root {...users} {...props}>
      <Combobox.Control>
        <Combobox.Input aria-label={label} tags={tags} placeholder="検索" />
        {clearable && <Combobox.ClearTrigger />}
      </Combobox.Control>
      <Combobox.Content>
        {users.collection.items.map((item) => (
          <Combobox.Item key={item.value} item={item}>
            <Combobox.ItemText>{item.label}</Combobox.ItemText>
          </Combobox.Item>
        ))}
      </Combobox.Content>
    </Combobox.Root>
  );
}
const tags = { multiple: true, tags: true, defaultValue: ["sato"] };
export const Multiple = () => (
  <Form>
    <Composed {...tags} name="people" clearable required />
  </Form>
);
export const FixedTags = () => (
  <div>
    <Composed {...tags} label="無効" disabled />
    <Composed {...tags} label="読み取り専用" {...readOnly(true)} />
  </div>
);
export const Custom = () => (
  <Form>
    <Composed name="custom" allowCustomValue defaultInputValue="山田" />
  </Form>
);

export const Required = () => (
  <Form>
    <Person name="own" defaultValue="sato" />
    <Person aria-label="必須" name="must" required />
  </Form>
);

/** 候補が、あとから届く */
export function Late() {
  const [items, setItems] = useState([]);
  return (
    <form>
      <Person name="person" items={items} defaultValue="sato" />
      <button type="button" onClick={() => setItems(people)}>
        受け取る
      </button>
      <button type="button" onClick={() => setItems(people.slice(1))}>
        佐藤を削除
      </button>
    </form>
  );
}

export const Labeled = () => (
  <div>
    <Field.Root>
      <Field.Label>担当者</Field.Label>
      <Person aria-label={undefined} />
    </Field.Root>
    <Person aria-label="固定" defaultValue="ito" {...readOnly(true)} />
  </div>
);

const many = Array.from({ length: 30 }, (_, index) => `候補 ${index + 1}`);
export const InDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger>編集</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>編集</Dialog.Title>
      <Dialog.Body>
        <Combobox aria-label="中" items={many} />
      </Dialog.Body>
    </Dialog.Content>
  </Dialog.Root>
);
