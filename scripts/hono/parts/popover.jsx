// Popover の見本。Dialog との組み合わせも含める
import { Button, Combobox, Dialog, Input, Menu, Popover, useComboboxCollection } from "ui";
import { classes, useDirect, useRef, useState } from "lib";

function Popovers() {
  return (
    <div>
      <Popover.Root>
        <Popover.Trigger>素のボタンで開く</Popover.Trigger>
        <Popover.Content>
          <Popover.Title>締め日</Popover.Title>
          <Popover.Description>翌月分として集計されます。</Popover.Description>
          <Popover.CloseTrigger>閉じる</Popover.CloseTrigger>
        </Popover.Content>
      </Popover.Root>
      <Popover.Root id="filter" positioning={{ placement: "bottom-start" }}>
        <Popover.Anchor {...classes("anchor")}>基準</Popover.Anchor>
        <Popover.Trigger asChild>
          <Button>絞り込み</Button>
        </Popover.Trigger>
        <Popover.Content
          aria-label="絞り込み"
          {...classes("content")}
          style={{ padding: "0.5rem" }}
        >
          <Popover.CloseTrigger asChild>
            <Button size="sm">適用</Button>
          </Popover.CloseTrigger>
        </Popover.Content>
      </Popover.Root>
    </div>
  );
}

/** HTML を比べる見本 */
export const markup = { Popovers };

function Behavior() {
  const [log, setLog] = useState([]);
  const add = (name) => () => setLog((all) => [...all, name]);
  return (
    <main>
      <div>
        <Popover.Root positioning={{ placement: "bottom-start" }}>
          <Popover.Trigger asChild>
            <Button onBlur={add("ボタンの onBlur")}>条件の表示</Button>
          </Popover.Trigger>
          <Popover.Content aria-label="条件" onBlur={add("中の onBlur")}>
            <Button onClick={add("実行")}>条件を実行</Button>
            <Input aria-label="条件の名前" />
            <Popover.CloseTrigger asChild>
              <Button>適用</Button>
            </Popover.CloseTrigger>
          </Popover.Content>
        </Popover.Root>
        <button type="button">次のボタン</button>
      </div>
      <output data-testid="log">{log.join("、")}</output>
      <button type="button" {...{ onClick: () => setLog([]) }}>
        記録を消す
      </button>
      <Refused />
      <Shared />
      <Anchored />
    </main>
  );
}

/** 閉じるのを断る */
function Refused() {
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState(0);
  return (
    <div>
      <Popover.Root
        open={open}
        onOpenChange={(details) =>
          details.open ? setOpen(true) : setRefused((count) => count + 1)
        }
      >
        <Popover.Trigger asChild>
          <Button>断る Popover</Button>
        </Popover.Trigger>
        <Popover.Content aria-label="断る">
          <Button onClick={() => setOpen(false)}>値で閉じる</Button>
        </Popover.Content>
      </Popover.Root>
      <output data-testid="refused">{refused}</output>
    </div>
  );
}

/** 開いている間だけ描画し、押したボタンの近くに 1 つだけ表示する */
function Shared() {
  const [anchor, setAnchor] = useState(null);
  const [focused, setFocused] = useState("");
  return (
    <div tabIndex={-1}>
      {["1 行目", "2 行目", "3 行目"].map((name) => (
        <Button
          key={name}
          onClick={(event) => setAnchor(event.currentTarget)}
          onFocus={() => setFocused(name)}
        >
          {name}
        </Button>
      ))}
      {anchor && (
        <Popover.Root
          open
          onOpenChange={(details) => !details.open && setAnchor(null)}
          anchor={anchor}
          positioning={{ placement: "bottom-start" }}
        >
          <Popover.Content aria-label="リアクション">
            <Input aria-label="リアクションを検索" />
            <Button
              onClick={() => {
                setFocused("");
                setAnchor(null);
              }}
            >
              確認済み
            </Button>
          </Popover.Content>
        </Popover.Root>
      )}
      <output data-testid="focused">{focused}</output>
    </div>
  );
}

/** Popover.Trigger を置かず、Popover.Anchor と open だけで開く */
function Anchored() {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      positioning={{ placement: "bottom-start" }}
    >
      <Popover.Anchor>
        <Button onClick={() => setOpen(true)}>履歴</Button>
      </Popover.Anchor>
      <Popover.Content aria-label="履歴の一覧">
        <button type="button">履歴を消す</button>
      </Popover.Content>
    </Popover.Root>
  );
}

/** Dialog との組み合わせ */
function WithDialog() {
  const [isEditing, setIsEditing] = useState(false);
  const headingRef = useRef(null);
  return (
    <main>
      <h4 ref={headingRef} tabIndex={-1}>
        請求書
      </h4>
      <Popover.Root positioning={{ placement: "bottom-start" }}>
        <Popover.Trigger asChild>
          <Button>請求書の詳細</Button>
        </Popover.Trigger>
        <Popover.Content aria-label="詳細">
          <Button onClick={() => setIsEditing(true)}>詳細から編集</Button>
        </Popover.Content>
      </Popover.Root>
      {isEditing && (
        <Dialog.Root open onOpenChange={() => setIsEditing(false)} returnFocusTo={headingRef}>
          <Dialog.Content>
            <Dialog.Title>請求書を編集</Dialog.Title>
            <Popover.Root positioning={{ placement: "bottom-start" }}>
              <Popover.Trigger asChild>
                <Button>検索条件</Button>
              </Popover.Trigger>
              <Popover.Content aria-label="条件">
                <Input aria-label="取引先" />
              </Popover.Content>
            </Popover.Root>
            <Dialog.CloseTrigger asChild>
              <Button>完了</Button>
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Root>
      )}
    </main>
  );
}

/** Hono では、signal をそのまま渡す */
function Direct() {
  const [open, setOpen] = useDirect(false);
  const [rowOpen, setRowOpen] = useDirect(false);
  const [row, setRow] = useDirect(null);
  return (
    <main>
      <Popover.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Popover.Trigger asChild>
          <Button>絞り込み</Button>
        </Popover.Trigger>
        <Popover.Content aria-label="絞り込み条件">
          <Input aria-label="取引先" />
        </Popover.Content>
      </Popover.Root>
      <button onClick={() => setOpen(true)}>外から開く</button>
      <div style={{ display: "flex", gap: "12rem" }}>
        {["商事", "物流"].map((name) => (
          <button
            key={name}
            // 開閉を先に変えても、新しい基準の近くに開くことを確かめる
            onClick={(event) => {
              setRowOpen(true);
              setRow(event.currentTarget);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <Popover.Root
        open={rowOpen}
        anchor={row}
        onOpenChange={(details) => setRowOpen(details.open)}
        positioning={{ placement: "bottom-start" }}
      >
        <Popover.Content aria-label="詳細">
          <button>編集</button>
        </Popover.Content>
      </Popover.Root>
      <Locked />
    </main>
  );
}

/** 閉じるのを断る */
function Locked() {
  const [open, setOpen] = useDirect(false);
  const [refused, setRefused] = useState(0);
  return (
    <div>
      <Popover.Root open={open} onOpenChange={() => setRefused((count) => count + 1)}>
        <Popover.Trigger>基準</Popover.Trigger>
        <Popover.Content aria-label="送信中">
          <button onClick={() => setOpen(false)}>中断</button>
        </Popover.Content>
      </Popover.Root>
      <button onClick={() => setOpen(true)}>送信</button>
      <output data-testid="locked">{refused}</output>
    </div>
  );
}

/** 中に Menu と Combobox を置く */
function WithLists() {
  const people = useComboboxCollection({ items: ["佐藤", "鈴木"] });
  const [open, setOpen] = useDirect(false);
  return (
    <main>
      <Popover.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Popover.Trigger asChild>
          <Button>条件</Button>
        </Popover.Trigger>
        <Popover.Content aria-label="一覧の条件">
          <Menu.Root>
            <Menu.Trigger asChild>
              <Button>並び順</Button>
            </Menu.Trigger>
            <Menu.Content>
              <Menu.Item value="due">
                <Menu.ItemText>期限</Menu.ItemText>
              </Menu.Item>
            </Menu.Content>
          </Menu.Root>
          <Combobox.Root {...people}>
            <Combobox.Control>
              <Combobox.Input aria-label="担当者" />
              <Combobox.Trigger />
            </Combobox.Control>
            <Combobox.Content>
              {people.collection.items.map((name) => (
                <Combobox.Item key={name} item={name}>
                  <Combobox.ItemText>{name}</Combobox.ItemText>
                </Combobox.Item>
              ))}
            </Combobox.Content>
          </Combobox.Root>
        </Popover.Content>
      </Popover.Root>
    </main>
  );
}

/** 操作を確かめる画面 */
export const scenes = { Behavior, WithDialog, WithLists, Direct };
