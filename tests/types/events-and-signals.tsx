/** @jsxImportSource hono/jsx */
// Hono 版の部品の型の確認。pnpm typecheck で確かめる
import { signal } from "hono/jsx/signal";
import { Button, Dialog, Drawer, Input, Popover, Table, Tooltip } from "@design-css/hono";

const on = signal(false);
const log = (event: FocusEvent) => console.log(event.relatedTarget);

// 中にフォーカスできる要素を置けない部品と、部品が自分で受け取るもの
export const accepted = [
  <Button onFocus={log} onBlur={log} />,
  <Input onFocus={log} onBlur={log} />,
  <Dialog.Trigger onFocus={log} />,
  <Tooltip.Trigger onFocus={log} onBlur={log} />,
  <Popover.Trigger onBlur={log} />,
  <Popover.Content onBlur={log} />,
  <Table.Row onFocusIn={log} onFocusOut={log} />,
];

// React と違い、中の要素のフォーカスでは呼ばれないので、受け取らない
export const refused = [
  // @ts-expect-error
  <Table.Root onFocus={log} />,
  // @ts-expect-error
  <Table.Row onFocus={log} />,
  // @ts-expect-error
  <Table.Cell onBlur={log} />,
  // @ts-expect-error
  <Dialog.Content onBlur={log} />,
  // @ts-expect-error
  <Popover.Content onFocus={log} />,
  // @ts-expect-error
  <Popover.Content onFocusOut={log} />,
  // @ts-expect-error
  <Popover.Trigger onFocusOut={log} />,
  // @ts-expect-error
  <Tooltip.Trigger onFocusIn={log} />,
];

/** signal をそのまま渡せる props */
export const signals = [
  <Dialog.Root open={on} />,
  <Drawer.Root open={on} placement="bottom" />,
  <Popover.Root open={on} anchor={signal<HTMLElement | null>(null)} />,
  <Tooltip.Root open={on} disabled={on} />,
  <Table.Row selected={on} />,
  <Table.SortableHead direction={signal<"asc" | "desc" | undefined>("asc")} />,
];

// 値だけを受ける props
export const values = [
  // @ts-expect-error
  <Dialog.Root modal={on} />,
  // @ts-expect-error
  <Dialog.Root unmountOnExit={on} />,
  // @ts-expect-error
  <Drawer.Root placement="top" />,
  // @ts-expect-error 確認の画面には Dialog を使う
  <Drawer.Root role="alertdialog" />,
  // @ts-expect-error
  <Tooltip.Root openDelay={signal(0)} />,
  // @ts-expect-error
  <Table.Root maxHeight={signal("16rem")} />,
  // @ts-expect-error
  <Table.Root pinnedColumns={signal(1)} />,
];
