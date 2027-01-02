import { Button, Card, Heading, Kbd, Menu, Tooltip } from "@design-css/react";
import { Item } from "../item";

export function KbdSection() {
  return (
    <section id="kbd">
      <h2>Kbd</h2>
      <Item title="標準">
        <div className="row">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
          <Kbd>Shift</Kbd>
          <Kbd>Enter</Kbd>
          <Kbd>半角/全角</Kbd>
        </div>
      </Item>
      <Item title="文の中">
        <div className="stretch">
          <p className="flush narrow">
            <Kbd>⌘</Kbd> <Kbd>K</Kbd> で検索を表示します。候補は <Kbd>↑</Kbd> <Kbd>↓</Kbd>{" "}
            で移動し、<Kbd>Enter</Kbd> で選択します。<Kbd>Esc</Kbd> を押すと閉じます。
          </p>
          <Heading>
            <Kbd>?</Kbd> キーボードショートカット
          </Heading>
        </div>
      </Item>
      <Item title="ボタンの中">
        <div className="row">
          <Button>
            保存 <Kbd>⌘S</Kbd>
          </Button>
          <Button emphasis="outline">
            検索 <Kbd>/</Kbd>
          </Button>
          <Button emphasis="outline" size="xs">
            検索 <Kbd>/</Kbd>
          </Button>
        </div>
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <Card.Body>
            送信は <Kbd>⌘</Kbd> <Kbd>Enter</Kbd>
          </Card.Body>
        </Card.Root>
      </Item>
      <Item title="Menu と Tooltip の中">
        <div className="row">
          <Menu.Root>
            <Menu.Trigger asChild>
              <Button emphasis="outline">編集</Button>
            </Menu.Trigger>
            <Menu.Content>
              <Menu.Item value="undo">
                元に戻す <Kbd>⌘</Kbd>
                <Kbd>Z</Kbd>
              </Menu.Item>
              <Menu.Item value="copy">
                すべての項目をコピー <Kbd>⌘</Kbd>
                <Kbd>C</Kbd>
              </Menu.Item>
              <Menu.Item value="rename">名前を変更</Menu.Item>
              <Menu.Separator />
              <Menu.Item value="delete" tone="danger">
                削除 <Kbd>Delete</Kbd>
              </Menu.Item>
            </Menu.Content>
          </Menu.Root>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button emphasis="outline">全文検索</Button>
            </Tooltip.Trigger>
            <Tooltip.Content>
              検索 <Kbd>⌘</Kbd> <Kbd>K</Kbd>
            </Tooltip.Content>
          </Tooltip.Root>
        </div>
      </Item>
    </section>
  );
}
