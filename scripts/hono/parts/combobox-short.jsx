// Combobox の短い書き方の見本。組み立てる書き方は combobox.jsx
import { Combobox, Dialog, Field, useComboboxCollection } from "ui";
import { classes, readOnly, useDirect, useState } from "lib";

const people = [
  { label: "佐藤", value: "sato", kana: "さとう" },
  { label: "鈴木", value: "suzuki", kana: "すずき" },
  { label: "高橋", value: "takahashi", kana: "たかはし", disabled: true },
  { label: "Tanaka", value: "tanaka", kana: "たなか" },
  { label: "伊藤", value: "ito", kana: "いとう" },
];
const kana = (person) => person.kana;

/** 組み立てる書き方。短い書き方と同じ形 */
function Composed({ label, placeholder, clearable, ...props }) {
  const users = useComboboxCollection({ items: people, keywords: kana });
  return (
    <Combobox.Root {...users} {...props}>
      <Combobox.Control>
        <Combobox.Input aria-label={label} placeholder={placeholder} />
        {clearable && <Combobox.ClearTrigger />}
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        {users.collection.items.map((item) => (
          <Combobox.Item key={item.value} item={item}>
            <Combobox.ItemText>{item.label}</Combobox.ItemText>
            <Combobox.ItemIndicator />
          </Combobox.Item>
        ))}
        <Combobox.Empty />
      </Combobox.Content>
    </Combobox.Root>
  );
}

/** 左に短い書き方、右に組み立てる書き方 */
const Pairs = () => (
  <main>
    {[
      ["標準", {}],
      [
        "設定あり",
        { clearable: true, placeholder: "氏名", size: "sm", name: "pair", required: true },
      ],
    ].map(([name, props]) => (
      <div key={name} data-pair={name}>
        <div>
          <Combobox
            aria-label={name}
            items={people}
            keywords={kana}
            defaultValue={props.clearable && "ito"}
            {...props}
          />
        </div>
        <div>
          <Composed label={name} defaultValue={props.clearable && ["ito"]} {...props} />
        </div>
      </div>
    ))}
  </main>
);

const Display = () => (
  <main>
    <Combobox aria-label="標準" items={["東京", "大阪"]} placeholder="都市を検索" />
    <Combobox
      aria-label="選択済み"
      items={people}
      defaultValue="ito"
      clearable
      size="sm"
      name="person"
      id="person"
      {...classes("wide")}
      style={{ width: 200 }}
    />
    <Combobox aria-label="無効" items={people} disabled defaultValue="ito" name="off" />
    <Combobox aria-label="読み取り専用" items={people} defaultValue="ito" {...readOnly(true)} />
    <Combobox aria-label="エラー" items={people} invalid required />
    <Field.Root required invalid>
      <Field.Label>担当者</Field.Label>
      <Combobox items={people} name="field" />
      <Field.HelperText>補足文</Field.HelperText>
      <Field.ErrorText>選択してください</Field.ErrorText>
    </Field.Root>
    <Field.Root disabled>
      <Field.Label>無効な欄</Field.Label>
      <Combobox items={people} />
    </Field.Root>
    <Field.Root {...readOnly(true)}>
      <Field.Label>変更できない欄</Field.Label>
      <Combobox items={people} defaultValue="ito" />
    </Field.Root>
  </main>
);

/** 値と候補を、Hono では signal のまま渡す */
function Direct() {
  const [value, setValue] = useDirect("sato");
  const [items, setItems] = useDirect(people);
  const [disabled, setDisabled] = useDirect(false);
  const [log, setLog] = useDirect("");
  const [held] = useDirect("sato");
  return (
    <main>
      <Combobox
        aria-label="値を持つ"
        items={items}
        keywords={kana}
        value={value}
        disabled={disabled}
        clearable
        placeholder="未選択"
        onValueChange={({ value }) => {
          setValue(value);
          setLog(JSON.stringify(value));
        }}
      />
      <Combobox aria-label="任せる" items={items} keywords={kana} placeholder="未選択" />
      <Combobox aria-label="変更を断る" items={items} value={held} />
      <button onClick={() => setValue("ito")}>伊藤に変更</button>
      <button onClick={() => setValue(null)}>選択なしに変更</button>
      <button
        onClick={() =>
          setItems([...people, { label: "渡辺", value: "watanabe", kana: "わたなべ" }])
        }
      >
        渡辺を追加
      </button>
      <button onClick={() => setItems(people.filter(({ value }) => value !== "suzuki"))}>
        鈴木を削除
      </button>
      <button
        onClick={() =>
          setItems(
            people.map((person) =>
              person.value === "ito" ? { ...person, label: "伊藤（営業）" } : person,
            ),
          )
        }
      >
        伊藤の名前を変更
      </button>
      <button onClick={() => setDisabled(true)}>無効にする</button>
      <output data-testid="log">{log}</output>
    </main>
  );
}

/** 値が決まったあとで、候補が届く */
function Late() {
  const [items, setItems] = useDirect([]);
  const [value, setValue] = useDirect("ito");
  return (
    <main>
      <form>
        <Combobox
          aria-label="値を持つ"
          name="held"
          items={items}
          value={value}
          onValueChange={({ value }) => setValue(value)}
        />
        <Combobox aria-label="任せる" name="own" items={items} defaultValue="sato" />
      </form>
      <button onClick={() => setItems(people)}>候補が届く</button>
      <button
        onClick={() =>
          setItems(people.map((person) => ({ ...person, label: `${person.label}さん` })))
        }
      >
        名前を変更
      </button>
      <button onClick={() => setItems([...people, { label: "渡辺", value: "watanabe" }])}>
        候補を追加
      </button>
    </main>
  );
}

function Form() {
  const [sent, setSent] = useState("");
  const [value, setValue] = useDirect(null);
  const [calls, setCalls] = useState("");
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(
            decodeURIComponent(new URLSearchParams(new FormData(event.currentTarget)).toString()),
          );
        }}
      >
        <Combobox
          aria-label="任せる"
          name="own"
          items={people}
          keywords={kana}
          defaultValue="sato"
          onValueChange={({ value }) => setCalls((all) => `${all}[${value}]`)}
        />
        <Combobox
          aria-label="値を持つ"
          name="held"
          items={people}
          keywords={kana}
          value={value}
          onValueChange={({ value }) => setValue(value)}
        />
        <Combobox aria-label="必須" name="must" items={["東京", "大阪"]} required />
        <Combobox aria-label="無効" name="off" items={people} disabled defaultValue="sato" />
        <button>送信</button>
        <button type="reset">リセット</button>
      </form>
      <output data-testid="sent">{sent}</output>
      <output data-testid="calls">{calls}</output>
    </main>
  );
}

const Places = () => (
  <main>
    <Dialog.Root>
      <Dialog.Trigger>Dialog を開く</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>編集</Dialog.Title>
        <Field.Root>
          <Field.Label>担当者</Field.Label>
          <Combobox items={people} />
        </Field.Root>
      </Dialog.Content>
    </Dialog.Root>
  </main>
);

export const markup = { Display };
export const scenes = { Pairs, Direct, Late, Form, Places };
