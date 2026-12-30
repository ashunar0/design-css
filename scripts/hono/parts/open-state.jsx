// 使う側が open を管理する書き方の見本。渡し方だけを変えて並べる。
// DatePicker は open を受け取らない。Tooltip はフォーカスを動かさないので、tooltip.jsx で確かめる
import {
  Button,
  Combobox,
  DatePicker,
  Dialog,
  Menu,
  Popover,
  Select,
  useComboboxCollection,
} from "ui";
import { useDirect, useState } from "lib";

const items = [
  { label: "佐藤", value: "sato", kana: "さとう" },
  { label: "鈴木", value: "suzuki", kana: "すずき" },
];

function People({ onOpenChange, ...props }) {
  const users = useComboboxCollection({ items, keywords: (item) => item.kana });
  return (
    <Combobox.Root
      defaultValue={["sato"]}
      {...users}
      {...props}
      onOpenChange={(details) => {
        users.onOpenChange(details);
        onOpenChange?.(details);
      }}
    >
      <Combobox.Control>
        <Combobox.Input aria-label="開く" />
        <Combobox.ClearTrigger />
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        <Combobox.Empty />
        {users.collection.items.map((item) => (
          <Combobox.Item key={item.value} item={item}>
            <Combobox.ItemText>{item.label}</Combobox.ItemText>
          </Combobox.Item>
        ))}
      </Combobox.Content>
    </Combobox.Root>
  );
}

const parts = {
  Combobox: People,
  ComboboxShort: (props) => (
    <Combobox
      aria-label="開く"
      items={items}
      keywords={(item) => item.kana}
      defaultValue="sato"
      clearable
      {...props}
    />
  ),
  Select: (props) => <Select aria-label="開く" items={items} placeholder="未選択" {...props} />,
  Menu: (props) => (
    <Menu.Root {...props}>
      <Menu.Trigger asChild>
        <Button>開く</Button>
      </Menu.Trigger>
      <Menu.Content>
        <Menu.Item value="a">項目</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  ),
  Popover: (props) => (
    <Popover.Root {...props}>
      <Popover.Trigger asChild>
        <Button>開く</Button>
      </Popover.Trigger>
      <Popover.Content aria-label="設定">
        <button>中</button>
      </Popover.Content>
    </Popover.Root>
  ),
  Dialog: (props) => (
    <Dialog.Root {...props}>
      <Dialog.Trigger asChild>
        <Button>開く</Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>確認</Dialog.Title>
        <button>中</button>
      </Dialog.Content>
    </Dialog.Root>
  ),
};

function Row({ name, children }) {
  return (
    <div data-testid={name} style={{ display: "flex", width: 500 }}>
      <input aria-label="前" />
      {children}
      <input aria-label="次" />
    </div>
  );
}

const sceneOf = (Part) => () => {
  const [value, setValue] = useState(false);
  const [direct, setDirect] = useDirect(false);
  const [refused, setRefused] = useState(false);
  return (
    <div>
      <Row name="渡さない">
        <Part />
      </Row>
      <Row name="値で渡す">
        <Part open={value} onOpenChange={({ open }) => setValue(open)} />
      </Row>
      <Row name="signal で渡す">
        <Part open={direct} onOpenChange={({ open }) => setDirect(open)} />
      </Row>
      <Row name="閉じるのを断る">
        <Part open={refused} onOpenChange={({ open }) => open && setRefused(true)} />
      </Row>
      <input aria-label="外側" style={{ position: "fixed", right: 0, bottom: 0 }} />
    </div>
  );
};

const Calendar = (props) => (
  <DatePicker.Root {...props}>
    <DatePicker.Control>
      <DatePicker.Input aria-label="日付" />
      <DatePicker.Trigger />
    </DatePicker.Control>
    <DatePicker.Content />
  </DatePicker.Root>
);

/** 一覧の位置。最初から開いている場合と、Dialog と Popover の中 */
const placesOf = (Part) => ({
  "": () => (
    <div data-testid="場所">
      <Part />
    </div>
  ),
  DefaultOpen: () => (
    <div data-testid="場所">
      <Part defaultOpen />
    </div>
  ),
  Open: () => {
    const [open, setOpen] = useState(true);
    return (
      <div>
        <div data-testid="場所">
          <Part open={open} onOpenChange={(details) => setOpen(details.open)} />
        </div>
        <button
          onClick={() => {
            setOpen(false);
            queueMicrotask(() => setOpen(true));
          }}
        >
          閉じてすぐ開く
        </button>
      </div>
    );
  },
  InDialog: () => (
    <Dialog.Root defaultOpen>
      <Dialog.Content>
        <Dialog.Title>編集</Dialog.Title>
        <div data-testid="場所">
          <Part />
        </div>
      </Dialog.Content>
    </Dialog.Root>
  ),
  InPopover: () => (
    <div>
      <Popover.Root defaultOpen>
        <Popover.Trigger asChild>
          <Button>設定</Button>
        </Popover.Trigger>
        <Popover.Content aria-label="設定">
          <div data-testid="場所">
            <Part />
          </div>
        </Popover.Content>
      </Popover.Root>
    </div>
  ),
});
const places = {
  Combobox: parts.Combobox,
  Select: parts.Select,
  Menu: parts.Menu,
  DatePicker: Calendar,
};

export const markup = {};
export const scenes = {
  ...Object.fromEntries(Object.entries(parts).map(([name, Part]) => [name, sceneOf(Part)])),
  ...Object.fromEntries(
    Object.entries(places).flatMap(([name, Part]) =>
      Object.entries(placesOf(Part)).map(([place, Scene]) => [`Place${name}${place}`, Scene]),
    ),
  ),
};
