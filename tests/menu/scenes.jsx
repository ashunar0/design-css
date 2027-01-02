// Menu の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Dialog } from "#ui/dialog";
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

/** 右クリックで開く。行ごとに同じメニューを使う */
export function Context() {
  const [ran, setRan] = useState("");
  const [row, setRow] = useState("");
  return (
    <main style={{ height: "24rem" }}>
      <button>前のボタン</button>
      <Menu.Root onTriggerValueChange={({ value }) => setRow(value)}>
        <ul>
          {["請求書", "見積書"].map((name) => (
            <Menu.ContextTrigger key={name} value={name} asChild>
              <li style={{ padding: "1rem" }}>
                <a href="#row">{name}</a> <input aria-label={`${name}のメモ`} />
              </li>
            </Menu.ContextTrigger>
          ))}
        </ul>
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
      <output>{ran && `${row}を${ran}`}</output>
    </main>
  );
}

/** 範囲の中に、別の範囲がある */
export const NestedContext = () => (
  <main>
    <Menu.Root aria-label="ページの操作">
      <Menu.ContextTrigger>
        <p>ページ</p>
        <Menu.Root>
          <Menu.ContextTrigger>
            <p>カード</p>
          </Menu.ContextTrigger>
          <Menu.Content aria-label="カードの操作">
            <Item value="open">開く</Item>
          </Menu.Content>
        </Menu.Root>
      </Menu.ContextTrigger>
      <Menu.Content>
        <Item value="reload">再読み込み</Item>
      </Menu.Content>
    </Menu.Root>
  </main>
);

/** 項目から Dialog を開く */
export function ContextDialog() {
  const [open, setOpen] = useState(false);
  return (
    <main>
      <Menu.Root>
        <Menu.ContextTrigger>
          <button>請求書</button>
        </Menu.ContextTrigger>
        <Menu.Content>
          <Item value="delete" tone="danger" onSelect={() => setOpen(true)}>
            削除
          </Item>
        </Menu.Content>
      </Menu.Root>
      <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Dialog.Content>
          <Dialog.Title>削除しますか</Dialog.Title>
          <Dialog.CloseTrigger>キャンセル</Dialog.CloseTrigger>
        </Dialog.Content>
      </Dialog.Root>
    </main>
  );
}
