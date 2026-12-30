// Menu の見本
import { Button, Dialog, Menu } from "ui";
import { classes, useState } from "lib";

const Trigger = ({ children, ...props }) => (
  <Menu.Trigger asChild>
    <Button {...props}>{children}</Button>
  </Menu.Trigger>
);
const Item = ({ children, ...props }) => (
  <Menu.Item {...props}>
    <Menu.ItemText>{children}</Menu.ItemText>
  </Menu.Item>
);

const Display = () => (
  <div>
    <Menu.Root id="basic">
      <Menu.Trigger id="trigger" {...classes("plain")}>
        素のボタン
      </Menu.Trigger>
      <Menu.Content aria-label="名前" {...classes("wide")} style={{ width: 200 }}>
        <Item value="edit" {...classes("custom")}>
          編集
        </Item>
        <Item value="off" disabled>
          無効
        </Item>
        <Menu.Separator />
        <Item value="delete" tone="danger" closeOnSelect={false} valueText="さくじょ">
          削除
        </Item>
      </Menu.Content>
    </Menu.Root>
    <Menu.Root>
      <Trigger disabled>無効なボタン</Trigger>
      <Menu.Content>
        <Menu.ItemGroup id="group">
          <Menu.ItemGroupLabel>表示</Menu.ItemGroupLabel>
          <Menu.CheckboxItem value="grid" checked>
            <Menu.ItemText>枠線</Menu.ItemText>
          </Menu.CheckboxItem>
          <Menu.CheckboxItem value="ruler" checked={false} disabled>
            <Menu.ItemText>定規</Menu.ItemText>
          </Menu.CheckboxItem>
        </Menu.ItemGroup>
        <Menu.RadioItemGroup value="b">
          <Menu.ItemGroupLabel>並び順</Menu.ItemGroupLabel>
          <Menu.RadioItem value="a">
            <Menu.ItemText>名前</Menu.ItemText>
          </Menu.RadioItem>
          <Menu.RadioItem value="b">
            <Menu.ItemText>日付</Menu.ItemText>
          </Menu.RadioItem>
        </Menu.RadioItemGroup>
      </Menu.Content>
    </Menu.Root>
    <Menu.Root lazyMount>
      <Trigger>開くまで描かない</Trigger>
      <Menu.Content>描かれない</Menu.Content>
    </Menu.Root>
  </div>
);

function Behavior() {
  const [log, setLog] = useState("");
  const [ran, setRan] = useState("");
  const [count, setCount] = useState(0);
  const run = (name) => () => setRan(name);
  return (
    <div>
      <Menu.Root
        onOpenChange={({ open }) => setLog((all) => all + (open ? "開" : "閉"))}
        onSelect={({ value }) => setLog((all) => `${all}[${value}]`)}
      >
        <Trigger>操作</Trigger>
        <Menu.Content>
          <Item value="copy" onSelect={run("コピー")}>
            コピー
          </Item>
          <Item value="off" disabled onSelect={run("無効")}>
            無効
          </Item>
          <Item value="count" closeOnSelect={false} onSelect={() => setCount(count + 1)}>
            数える {count}
          </Item>
          <Item value="print" onSelect={run("Print")}>
            Print
          </Item>
          <Item value="paste" onSelect={run("Paste")}>
            Paste
          </Item>
        </Menu.Content>
      </Menu.Root>
      <output data-testid="log">{log}</output>
      <output data-testid="ran">{ran}</output>
      <output data-testid="count">{count}</output>
      <button>外側</button>
    </div>
  );
}

function Nested() {
  const [ran, setRan] = useState("");
  return (
    <div style={{ paddingInlineEnd: 400 }}>
      <Menu.Root>
        <Trigger>親</Trigger>
        <Menu.Content>
          <Item value="open">開く</Item>
          <Menu.Root>
            <Menu.TriggerItem>
              <Menu.ItemText>共有</Menu.ItemText>
            </Menu.TriggerItem>
            <Menu.Content>
              <Item value="mail" onSelect={() => setRan("メール")}>
                メール
              </Item>
              <Menu.Root>
                <Menu.TriggerItem>その他</Menu.TriggerItem>
                <Menu.Content>
                  <Item value="link" onSelect={() => setRan("リンク")}>
                    リンク
                  </Item>
                </Menu.Content>
              </Menu.Root>
            </Menu.Content>
          </Menu.Root>
          <Item value="close">閉じる</Item>
        </Menu.Content>
      </Menu.Root>
      <output data-testid="ran">{ran}</output>
    </div>
  );
}

function Options() {
  const [grid, setGrid] = useState(false);
  const [order, setOrder] = useState("name");
  return (
    <div>
      <Menu.Root closeOnSelect={false}>
        <Trigger>表示</Trigger>
        <Menu.Content>
          <Menu.CheckboxItem value="grid" checked={grid} onCheckedChange={setGrid}>
            <Menu.ItemText>枠線</Menu.ItemText>
          </Menu.CheckboxItem>
          <Menu.RadioItemGroup value={order} onValueChange={({ value }) => setOrder(value)}>
            <Menu.ItemGroupLabel>並び順</Menu.ItemGroupLabel>
            <Menu.RadioItem value="name">
              <Menu.ItemText>名前</Menu.ItemText>
            </Menu.RadioItem>
            <Menu.RadioItem value="date">
              <Menu.ItemText>日付</Menu.ItemText>
            </Menu.RadioItem>
          </Menu.RadioItemGroup>
        </Menu.Content>
      </Menu.Root>
    </div>
  );
}

function Places() {
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(["一"]);
  const [ran, setRan] = useState("");
  return (
    <div>
      <Menu.Root>
        <Trigger>行の操作</Trigger>
        <Menu.Content>
          <Item value="edit" onSelect={() => setDialogOpen(true)}>
            編集
          </Item>
        </Menu.Content>
      </Menu.Root>
      <Dialog.Root open={isDialogOpen} onOpenChange={(details) => setDialogOpen(details.open)}>
        <Dialog.Content>
          <Dialog.Title>編集</Dialog.Title>
          <Menu.Root>
            <Trigger>中の操作</Trigger>
            <Menu.Content>
              <Item value="a" onSelect={() => setRan("中")}>
                中の項目
              </Item>
            </Menu.Content>
          </Menu.Root>
        </Dialog.Content>
      </Dialog.Root>
      <Menu.Root
        open={open}
        onOpenChange={(details) => setOpen(details.open)}
        lazyMount
        unmountOnExit
      >
        <Trigger>値を持つ</Trigger>
        <Menu.Content>
          {items.map((name) => (
            <Item key={name} value={name} onSelect={() => setRan(name)}>
              {name}
            </Item>
          ))}
        </Menu.Content>
      </Menu.Root>
      <Menu.Root open={false}>
        <Trigger>開くのを断る</Trigger>
        <Menu.Content>
          <Item value="x">項目</Item>
        </Menu.Content>
      </Menu.Root>
      <button onClick={() => setOpen(true)}>外から開く</button>
      <button onClick={() => setItems([...items, "二"])}>項目を追加</button>
      <output data-testid="ran">{ran}</output>
    </div>
  );
}

export const markup = { Display, Options };
export const scenes = { Behavior, Nested, Places };
