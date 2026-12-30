import { useState } from "react";
import {
  Button,
  Dialog,
  Field,
  Input,
  Popover,
  Select,
  createListCollection,
} from "@design-css/react";
import { Item } from "../item";

const statuses = createListCollection({
  items: [
    { label: "下書き", value: "draft" },
    { label: "承認待ち", value: "pending" },
    { label: "送付済み", value: "sent" },
  ],
});

function StatusSelect() {
  return (
    <Field.Root>
      <Field.Label>ステータス</Field.Label>
      <Select.Root collection={statuses}>
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText placeholder="選択してください" />
            <Select.Indicator />
          </Select.Trigger>
        </Select.Control>
        <Select.Content>
          {statuses.items.map((item) => (
            <Select.Item key={item.value} item={item}>
              <Select.ItemText>{item.label}</Select.ItemText>
              <Select.ItemIndicator />
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    </Field.Root>
  );
}

function FilterPopover({ label }: { label: string }) {
  return (
    <Popover.Root positioning={{ placement: "bottom-start" }}>
      <Popover.Trigger asChild>
        <Button emphasis="outline">{label}</Button>
      </Popover.Trigger>
      <Popover.Content>
        <Popover.Title>絞り込み</Popover.Title>
        <div style={{ display: "grid", gap: "1rem", marginTop: "0.75rem" }}>
          <Field.Root>
            <Field.Label>取引先</Field.Label>
            <Input />
          </Field.Root>
          <StatusSelect />
          <Popover.CloseTrigger asChild>
            <Button size="sm" style={{ justifySelf: "start" }}>
              適用
            </Button>
          </Popover.CloseTrigger>
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

function HelpPopover({
  label,
  placement,
}: {
  label: string;
  placement?: "top" | "right" | "bottom-end" | "left";
}) {
  return (
    <Popover.Root positioning={{ placement }}>
      <Popover.Trigger asChild>
        <Button emphasis="outline">{label}</Button>
      </Popover.Trigger>
      <Popover.Content>
        <Popover.Title>締め日</Popover.Title>
        <Popover.Description>
          締め日を過ぎた請求書は、翌月分として集計されます。
        </Popover.Description>
      </Popover.Content>
    </Popover.Root>
  );
}

function AnchorPopover() {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      positioning={{ placement: "bottom-start" }}
    >
      <Popover.Anchor>
        <Input aria-label="メモ" defaultValue="この欄の下に表示" />
      </Popover.Anchor>
      <Popover.Trigger asChild>
        <Button emphasis="outline">履歴</Button>
      </Popover.Trigger>
      <Popover.Content aria-label="履歴">履歴はありません。</Popover.Content>
    </Popover.Root>
  );
}

/** Popover を行ごとには置かず、押したボタンの近くに 1 つだけ表示する */
function SharedPopover() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [reaction, setReaction] = useState("");
  return (
    // フォーカスできる要素の中にボタンがあると、Safari はクリックでこの要素にフォーカスを置く
    <div className="row" tabIndex={-1}>
      {["1 行目", "2 行目", "3 行目"].map((name) => (
        <Button key={name} emphasis="outline" onClick={(event) => setAnchor(event.currentTarget)}>
          {name}にリアクション
        </Button>
      ))}
      {anchor && (
        <Popover.Root
          open
          onOpenChange={({ open }) => !open && setAnchor(null)}
          anchor={anchor}
          positioning={{ placement: "bottom-start" }}
        >
          <Popover.Content aria-label="リアクションを選択" style={{ padding: "0.5rem" }}>
            <Input aria-label="リアクションを検索" />
            <Button
              emphasis="ghost"
              onClick={() => {
                setReaction(`${anchor.textContent}: 確認済み`);
                setAnchor(null);
              }}
            >
              確認済み
            </Button>
          </Popover.Content>
        </Popover.Root>
      )}
      <span data-testid="reaction">{reaction}</span>
    </div>
  );
}

export function PopoverSection() {
  return (
    <section>
      <h2>Popover</h2>
      <Item title="見出しと説明">
        <div className="row">
          <HelpPopover label="締め日の説明" />
          <HelpPopover label="上" placement="top" />
          <HelpPopover label="右" placement="right" />
          <HelpPopover label="右端にそろえる" placement="bottom-end" />
        </div>
      </Item>
      <Item title="フォーム">
        <div className="row">
          <FilterPopover label="絞り込み" />
        </div>
      </Item>
      <Item title="別の要素の近くに表示">
        <div className="row">
          <AnchorPopover />
        </div>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">請求書を検索</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>請求書を検索</Dialog.Title>
              <Dialog.Body>
                <FilterPopover label="検索条件" />
              </Dialog.Body>
              <div className="popover-actions">
                <Dialog.CloseTrigger asChild>
                  <Button emphasis="outline">キャンセル</Button>
                </Dialog.CloseTrigger>
              </div>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Item title="一部のテーマ">
        <div className="themes">
          {(["light", "dark"] as const).map((theme) => (
            <div key={theme} className="theme" data-theme={theme}>
              <div className="row">
                <FilterPopover label={`${theme} の絞り込み`} />
              </div>
            </div>
          ))}
        </div>
      </Item>
      <Item title="anchor（Trigger なし）">
        <SharedPopover />
      </Item>
    </section>
  );
}
