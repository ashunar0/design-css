// Dialog や Popover の中に、候補の一覧などを重ねた見本。React 版と Hono 版の両方で使う
import { Combobox } from "#ui/combobox";
import { Dialog } from "#ui/dialog";
import { Popover } from "#ui/popover";
import { Select } from "#ui/select";
import { Tooltip } from "#ui/tooltip";

const items = [
  { label: "佐藤", value: "sato" },
  { label: "鈴木", value: "suzuki" },
];

export const InDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger>編集</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>編集</Dialog.Title>
      <Select aria-label="担当者" items={items} />
      <Tooltip.Root openDelay={0}>
        <Tooltip.Trigger>再計算</Tooltip.Trigger>
        <Tooltip.Content>合計を計算し直します。</Tooltip.Content>
      </Tooltip.Root>
    </Dialog.Content>
  </Dialog.Root>
);

export const InPopover = () => (
  <main style={{ height: "40rem" }}>
    <Popover.Root positioning={{ placement: "bottom-start" }}>
      <Popover.Trigger>条件</Popover.Trigger>
      <Popover.Content aria-label="条件の中身">
        <Combobox aria-label="担当者" items={items} />
      </Popover.Content>
    </Popover.Root>
  </main>
);
