// Combobox の見本
import { Combobox, Dialog, Field, useComboboxCollection } from "ui";
import { classes, readOnly, useState } from "lib";

const people = [
  { label: "佐藤", value: "sato", kana: "さとう" },
  { label: "鈴木", value: "suzuki", kana: "すずき" },
  { label: "高橋", value: "takahashi", kana: "たかはし", disabled: true },
  { label: "Tanaka", value: "tanaka", kana: "たなか" },
  { label: "伊藤", value: "ito", kana: "いとう" },
];

function Person({
  items = people,
  label,
  placeholder,
  clearable,
  tags,
  input,
  children,
  ...props
}) {
  const users = useComboboxCollection({ items, keywords: (user) => user.kana });
  const { onInputValueChange, onOpenChange, ...rest } = props;
  return (
    <Combobox.Root
      {...users}
      onInputValueChange={(details) => {
        users.onInputValueChange(details);
        onInputValueChange?.(details);
      }}
      onOpenChange={(details) => {
        users.onOpenChange(details);
        onOpenChange?.(details);
      }}
      {...rest}
    >
      {children}
      <Combobox.Control>
        <Combobox.Input aria-label={label} placeholder={placeholder} tags={tags} {...input} />
        {clearable && <Combobox.ClearTrigger />}
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        <Combobox.Empty />
        {users.collection.items.map((item) => (
          <Combobox.Item key={item.value} item={item}>
            <Combobox.ItemText>{item.label}</Combobox.ItemText>
            <Combobox.ItemIndicator />
          </Combobox.Item>
        ))}
      </Combobox.Content>
    </Combobox.Root>
  );
}

const Display = () => (
  <div>
    <Person label="標準" placeholder="氏名" />
    <Person
      label="選択済み"
      defaultValue={["ito"]}
      clearable
      name="person"
      size="sm"
      id="person"
      {...classes("wide")}
      style={{ width: 200 }}
    />
    <Person
      label="複数"
      multiple
      tags
      defaultValue={["sato", "ito"]}
      name="people"
      placeholder="氏名"
      required
    />
    <Person label="自由入力" allowCustomValue defaultInputValue="山田" name="custom" />
    <Person label="無効" disabled defaultValue={["ito"]} name="off" multiple tags />
    <Person label="読み取り専用" {...readOnly(true)} defaultValue={["ito"]} multiple tags />
    <Person label="エラー" invalid required />
    <Person lazyMount label="開くまで描かない">
      <Combobox.Label>ラベル</Combobox.Label>
    </Person>
    <Field.Root required invalid>
      <Field.Label>担当者</Field.Label>
      <Person />
      <Field.HelperText>補足文</Field.HelperText>
      <Field.ErrorText>選択してください</Field.ErrorText>
    </Field.Root>
    <Field.Root disabled>
      <Field.Label>無効な欄</Field.Label>
      <Person />
    </Field.Root>
  </div>
);

function Behavior() {
  const [value, setValue] = useState(["sato"]);
  const [opens, setOpens] = useState("");
  const [values, setValues] = useState("");
  return (
    <div>
      <Person
        label="任せる"
        clearable
        placeholder="未選択"
        onOpenChange={({ open }) => setOpens((all) => all + (open ? "開" : "閉"))}
        onValueChange={({ value }) => setValues((all) => `${all}[${value}]`)}
      />
      <Person label="値を持つ" value={value} onValueChange={(details) => setValue(details.value)} />
      <Person label="変更を断る" value={["sato"]} />
      <button onClick={() => setValue(["ito"])}>伊藤に変更</button>
      <button onClick={() => setValue([])}>選択なしに変更</button>
      <output data-testid="opens">{opens}</output>
      <output data-testid="values">{values}</output>
      <output data-testid="value">{value.join()}</output>
    </div>
  );
}

function Form() {
  const [sent, setSent] = useState("");
  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(
            decodeURIComponent(new URLSearchParams(new FormData(event.currentTarget)).toString()),
          );
        }}
      >
        <Person label="一人" name="one" defaultValue={["sato"]} />
        <Person label="複数" name="many" multiple tags defaultValue={["sato"]} />
        <Person label="自由" name="custom" allowCustomValue defaultInputValue="山田" />
        <button>送信</button>
        <button type="reset">リセット</button>
      </form>
      {/* フォームの中に置くと、リセットのときにブラウザが文字を作り直し、Hono が持つ要素とずれる */}
      <output data-testid="sent">{sent}</output>
    </div>
  );
}

const Places = () => (
  <div>
    <Dialog.Root>
      <Dialog.Trigger>Dialog を開く</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>編集</Dialog.Title>
        <Field.Root>
          <Field.Label>担当者</Field.Label>
          <Person unmountOnExit />
        </Field.Root>
      </Dialog.Content>
    </Dialog.Root>
  </div>
);

export const markup = { Display };
/** 値が決まったあとで、候補が届く。複数選択と allowCustomValue では、入力欄の文字は変わらない */
function Late() {
  const [items, setItems] = useState([]);
  return (
    <div>
      <Person label="一人" items={items} defaultValue={["sato"]} />
      <Person label="複数" items={items} defaultValue={["sato"]} multiple />
      <Person
        label="自由"
        items={items}
        defaultValue={["sato"]}
        defaultInputValue="山田"
        allowCustomValue
      />
      <button onClick={() => setItems(people)}>候補が届く</button>
      <button
        onClick={() =>
          setItems(people.map((person) => ({ ...person, label: `${person.label}さん` })))
        }
      >
        名前を変更
      </button>
    </div>
  );
}

export const scenes = { Late, Behavior, Form, Places };
