// 候補の一覧の位置を確認する見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Dialog } from "#ui/dialog";
import { Menu } from "#ui/menu";
import { Select } from "#ui/select";

const items = [
  { label: "佐藤", value: "sato" },
  { label: "鈴木", value: "suzuki" },
];

const Person = (props) => <Select aria-label="担当者" items={items} {...props} />;

export const Lists = () => (
  <main>
    <Person />
    <Menu.Root>
      <Menu.Trigger>操作</Menu.Trigger>
      <Menu.Content>
        <Menu.Item value="edit">編集</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  </main>
);

/** 最初から開いている */
export function Opened() {
  const [open, setOpen] = useState(true);
  const reopen = () => {
    setOpen(false);
    setTimeout(() => setOpen(true));
  };
  return (
    <main style={{ padding: "3rem" }}>
      <Person open={open} onOpenChange={(details) => setOpen(details.open)} />
      <button onClick={reopen}>閉じてすぐ開く</button>
    </main>
  );
}

/** ゆっくり開く Dialog */
export const InDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger>編集</Dialog.Trigger>
    <Dialog.Content style={{ transitionDuration: "0.5s" }}>
      <Dialog.Title>編集</Dialog.Title>
      <Person />
    </Dialog.Content>
  </Dialog.Root>
);
