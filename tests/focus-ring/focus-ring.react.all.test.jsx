// :focus-visible の書き忘れを、全コンポーネントで見つける。CSS は共通なので、React 版だけで確認する
import "@design-css/styles/styles.css";
import {
  Combobox,
  createListCollection,
  Dialog,
  Drawer,
  Menu,
  Popover,
  toaster,
  Tooltip,
} from "@design-css/react";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { App } from "../../demo/app";
import { applyDesign } from "../../demo/design";

const cities = createListCollection({ items: ["東京", "大阪"] });

/** 見た目を持たない Trigger を、そのまま置く。確認画面では、Button を asChild で渡している */
const Triggers = () => (
  <div>
    <Dialog.Root>
      <Dialog.Trigger>Dialog を開く</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>題名</Dialog.Title>
        <Dialog.CloseTrigger>閉じる</Dialog.CloseTrigger>
      </Dialog.Content>
    </Dialog.Root>
    <Drawer.Root>
      <Drawer.Trigger>Drawer を開く</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Title>題名</Drawer.Title>
        <Drawer.CloseTrigger>閉じる</Drawer.CloseTrigger>
      </Drawer.Content>
    </Drawer.Root>
    <Popover.Root>
      <Popover.Trigger>Popover を開く</Popover.Trigger>
      <Popover.Content>
        <Popover.CloseTrigger>閉じる</Popover.CloseTrigger>
      </Popover.Content>
    </Popover.Root>
    <Menu.Root>
      <Menu.Trigger>Menu を開く</Menu.Trigger>
    </Menu.Root>
    <Tooltip.Root>
      <Tooltip.Trigger>Tooltip を表示</Tooltip.Trigger>
    </Tooltip.Root>
    <Combobox.Root collection={cities}>
      <Combobox.Control>
        <Combobox.Input aria-label="拠点" />
        <Combobox.Trigger focusable />
      </Combobox.Control>
    </Combobox.Root>
  </div>
);

/** root の中の要素にフォーカスし、枠がブラウザの標準のまま（outline-style が auto）のものを返す。同じ種類は 1 つだけ調べる */
function visit(root, seen = new Set()) {
  const defaults = [];
  for (const element of root.querySelectorAll("[data-scope]")) {
    const name = `${element.dataset.scope} の ${element.dataset.part}`;
    if (seen.has(name)) continue;
    if (!element.matches("a, button, input, textarea, select, summary, [tabindex]")) continue;
    element.focus();
    if (document.activeElement !== element || !element.matches(":focus-visible")) continue;
    seen.add(name);
    const { outlineStyle, opacity } = getComputedStyle(element);
    // FileUpload の入力欄のように、透明にして、隣の要素に枠を表示するものは除く
    if (outlineStyle === "auto" && opacity !== "0") defaults.push(name);
  }
  return { seen: [...seen], defaults };
}

/** 画面と、閉じている Dialog や Popover の中を調べる */
function visitAll() {
  const seen = new Set();
  const defaults = [...visit(document, seen).defaults];
  for (const dialog of document.querySelectorAll("dialog[data-scope]:not([open], :popover-open)")) {
    if (dialog.popover) dialog.showPopover();
    else dialog.show();
    defaults.push(...visit(dialog, seen).defaults);
  }
  return { seen: [...seen], defaults };
}

// Dialog や Menu の Trigger に素のボタンを使うと、枠がブラウザの標準の色になっていた
test("フォーカスの枠が、ブラウザの標準のままのコンポーネントがない", async () => {
  applyDesign("hisui", "light");
  mount(() => (
    <div>
      <Triggers />
      <App initialPage="parts" initialDesign="hisui" initialTheme="light" />
    </div>
  ));
  await expect.element(page.getByText("Dialog を開く")).toBeVisible();
  // 最後の操作がキーボードなら、focus() で移っても :focus-visible になる
  await userEvent.keyboard("{Shift}");

  // カレンダーは、開くまで中身がない
  page.getByRole("button", { name: "請求期間 カレンダーを開く" }).element().focus();
  await userEvent.keyboard("{Enter}");
  const calendar = page.getByRole("application");
  await expect.poll(() => calendar.query()?.contains(document.activeElement)).toBe(true);
  const inCalendar = visit(calendar.element());
  expect(inCalendar.seen).toContain("date-picker の table-cell-trigger");
  expect(inCalendar.defaults).toEqual([]);
  await userEvent.keyboard("{Escape}");
  await expect.element(calendar).not.toBeInTheDocument();

  // 通知の中のボタンは、外のボタンと同じ種類なので、分けて調べる
  onTestFinished(() => void toaster.remove());
  toaster.create({ title: "削除しました", duration: Infinity, action: { label: "元に戻す" } });
  const toast = page.getByRole("status", { name: "削除しました" });
  await expect.element(toast).toBeVisible();
  const inToast = visit(toast.element());
  expect(inToast).toEqual({ seen: ["button の root"], defaults: [] });

  const { seen, defaults } = visitAll();
  expect(seen).toContain("collapsible の trigger");
  expect(seen).toContain("accordion の item-trigger");
  expect(seen.length).toBeGreaterThan(30);
  expect(defaults).toEqual([]);
});
