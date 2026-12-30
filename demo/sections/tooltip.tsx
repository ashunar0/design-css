import { Button, Dialog, Icon, IconButton, Tooltip } from "@design-css/react";
import { Item } from "../item";

// Lucide の Pencil
const PencilIcon = () => (
  <Icon>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4" />
    </svg>
  </Icon>
);

function EditButton({ label = "編集" }: { label?: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <IconButton label={label}>
          <PencilIcon />
        </IconButton>
      </Tooltip.Trigger>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}

export function TooltipSection() {
  return (
    <section>
      <h2>Tooltip</h2>
      <Item title="アイコンだけのボタン">
        <div className="row">
          <EditButton />
          <EditButton label="名前を変更" />
        </div>
      </Item>
      <Item title="位置">
        <div className="row">
          {(["top", "bottom", "left", "right"] as const).map((placement) => (
            <Tooltip.Root key={placement} positioning={{ placement }}>
              <Tooltip.Trigger asChild>
                <Button emphasis="outline">{placement}</Button>
              </Tooltip.Trigger>
              <Tooltip.Content>最終更新: 12月28日</Tooltip.Content>
            </Tooltip.Root>
          ))}
        </div>
      </Item>
      <Item title="長い文">
        <div className="row">
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Button emphasis="outline">再計算</Button>
            </Tooltip.Trigger>
            <Tooltip.Content>
              明細の金額をもとに、消費税と合計金額を計算し直します。
            </Tooltip.Content>
          </Tooltip.Root>
        </div>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">担当者を表示</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>担当者</Dialog.Title>
              <Dialog.Body className="row">
                佐藤 花子
                <EditButton label="担当者を編集" />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Item title="一部のテーマ">
        <div className="themes">
          {(["light", "dark"] as const).map((theme) => (
            <div key={theme} className="theme" data-theme={theme}>
              <div className="row">
                <EditButton label={`${theme} の編集`} />
              </div>
            </div>
          ))}
        </div>
      </Item>
    </section>
  );
}
