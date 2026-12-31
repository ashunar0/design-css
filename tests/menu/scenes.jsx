// Menu の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Menu } from "#ui/menu";

const Item = ({ children, ...props }) => (
  <Menu.Item {...props}>
    <Menu.ItemText>{children}</Menu.ItemText>
  </Menu.Item>
);

/** 入れ子を含む。選択した項目を表示する */
export function Nested() {
  const [ran, setRan] = useState("");
  return (
    <main>
      <Menu.Root>
        <Menu.Trigger>操作</Menu.Trigger>
        <Menu.Content>
          <Item value="edit" onSelect={() => setRan("編集")}>
            編集
          </Item>
          <Menu.Root>
            <Menu.TriggerItem>
              <Menu.ItemText>共有</Menu.ItemText>
            </Menu.TriggerItem>
            <Menu.Content>
              <Item value="mail" onSelect={() => setRan("メール")}>
                メール
              </Item>
            </Menu.Content>
          </Menu.Root>
        </Menu.Content>
      </Menu.Root>
      <output>{ran}</output>
    </main>
  );
}

/** 選択しても閉じない */
export function Options() {
  const [grid, setGrid] = useState(false);
  const [order, setOrder] = useState("name");
  const [count, setCount] = useState(0);
  return (
    <main>
      <Menu.Root closeOnSelect={false}>
        <Menu.Trigger>表示</Menu.Trigger>
        <Menu.Content>
          <Menu.CheckboxItem value="grid" checked={grid} onCheckedChange={setGrid}>
            <Menu.ItemText>枠線</Menu.ItemText>
          </Menu.CheckboxItem>
          <Menu.RadioItemGroup value={order} onValueChange={({ value }) => setOrder(value)}>
            <Menu.RadioItem value="name">
              <Menu.ItemText>名前順</Menu.ItemText>
            </Menu.RadioItem>
            <Menu.RadioItem value="date">
              <Menu.ItemText>日付順</Menu.ItemText>
            </Menu.RadioItem>
          </Menu.RadioItemGroup>
          <Item value="zoom" onSelect={() => setCount(count + 1)}>
            拡大
          </Item>
          <Item value="reset" disabled onSelect={() => setCount(0)}>
            元に戻す
          </Item>
        </Menu.Content>
      </Menu.Root>
      <output>{count}</output>
    </main>
  );
}
