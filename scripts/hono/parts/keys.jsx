// 一覧から描くときのように、部品に key を付けた見本。React は、開発時に key の扱いの間違いを 1 画面で 1 回だけ警告するので、部品ごとに画面を分ける
import { Combobox, Menu, Select, createListCollection } from "ui";
import { useDirect } from "lib";

const items = [
  { label: "佐藤", value: "sato" },
  { label: "鈴木", value: "suzuki" },
];
const collection = createListCollection({ items });

const inMenu = (children) => (
  <main>
    <Menu.Root>
      <Menu.Trigger>操作</Menu.Trigger>
      <Menu.Content>{children}</Menu.Content>
    </Menu.Root>
  </main>
);

const parts = {
  "Menu.Item": () =>
    inMenu(
      items.map(({ label, value }) => (
        <Menu.Item key={value} value={value}>
          {label}
        </Menu.Item>
      )),
    ),
  "Menu.CheckboxItem": () =>
    inMenu(
      items.map(({ label, value }) => (
        <Menu.CheckboxItem key={value} value={value} checked>
          <Menu.ItemText>{label}</Menu.ItemText>
        </Menu.CheckboxItem>
      )),
    ),
  "Menu.RadioItem": () =>
    inMenu(
      <Menu.RadioItemGroup value="sato">
        {items.map(({ label, value }) => (
          <Menu.RadioItem key={value} value={value}>
            <Menu.ItemText>{label}</Menu.ItemText>
          </Menu.RadioItem>
        ))}
      </Menu.RadioItemGroup>,
    ),
  "Select.Root": () => (
    <main>
      {items.map(({ label, value }) => (
        <Select.Root key={value} collection={collection}>
          <Select.Control>
            <Select.Trigger aria-label={label} />
          </Select.Control>
        </Select.Root>
      ))}
    </main>
  ),
  Select: () => (
    <main>
      {items.map(({ label, value }) => (
        <Select key={value} aria-label={label} items={items} />
      ))}
    </main>
  ),
  "Combobox.Root": () => (
    <main>
      {items.map(({ label, value }) => (
        <Combobox.Root key={value} collection={collection}>
          <Combobox.Control>
            <Combobox.Input aria-label={label} />
          </Combobox.Control>
        </Combobox.Root>
      ))}
    </main>
  ),
  Combobox: () => (
    <main>
      {items.map(({ label, value }) => (
        <Combobox key={value} aria-label={label} items={items} />
      ))}
    </main>
  ),
};

/** 値を、Hono では signal のまま渡す */
function Direct() {
  const [checked, setChecked] = useDirect(false);
  const [disabled, setDisabled] = useDirect(false);
  const [value, setValue] = useDirect("sato");
  const [title, setTitle] = useDirect("変更前");
  return (
    <div>
      {inMenu([
        <Menu.CheckboxItem
          key="grid"
          value="grid"
          checked={checked}
          disabled={disabled}
          title={title}
        >
          <Menu.ItemText>枠線</Menu.ItemText>
        </Menu.CheckboxItem>,
        <Menu.RadioItemGroup key="names" value={value}>
          {items.map(({ label, value }) => (
            <Menu.RadioItem key={value} value={value} disabled={disabled}>
              <Menu.ItemText>{label}</Menu.ItemText>
            </Menu.RadioItem>
          ))}
        </Menu.RadioItemGroup>,
      ])}
      <button
        onClick={() => {
          setChecked(true);
          setValue("suzuki");
          setTitle("変更後");
        }}
      >
        値を変更
      </button>
      <button onClick={() => setDisabled(true)}>無効にする</button>
    </div>
  );
}

export const markup = parts;
export const scenes = { Direct };
