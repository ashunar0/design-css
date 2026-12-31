// :focus-visible の書き忘れを、全コンポーネントで見つける。CSS は共通なので、React 版だけで確認する
import "@design-css/styles/styles.css";
import {
  Combobox,
  createListCollection,
  Dialog,
  Menu,
  Popover,
  Tooltip,
} from "@design-css/react";
import { mount } from "#lib";
import { expect, test } from "vitest";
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

/** フォーカスした要素のうち、枠がブラウザの標準のまま（outline-style が auto）のもの */
function defaultRings() {
  const names = new Set();
  let count = 0;
  const visit = (root) => {
    for (const element of root.querySelectorAll("[data-scope]")) {
      if (!element.matches("a, button, input, textarea, select, [tabindex]")) continue;
      element.focus();
      if (document.activeElement !== element || !element.matches(":focus-visible")) continue;
      count++;
      const { outlineStyle, opacity } = getComputedStyle(element);
      // FileUpload の入力欄のように、透明にして、隣の要素に枠を表示するものは除く
      if (outlineStyle === "auto" && opacity !== "0")
        names.add(`${element.dataset.scope} の ${element.dataset.part}`);
    }
  };
  visit(document);
  for (const dialog of document.querySelectorAll("dialog[data-scope]:not([open], :popover-open)")) {
    if (dialog.popover) dialog.showPopover();
    else dialog.show();
    visit(dialog);
  }
  return { count, names: [...names].sort() };
}

// d38c81c: Dialog や Menu の Trigger に素のボタンを使うと、枠がブラウザの標準の色になっていた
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
  const { count, names } = defaultRings();
  expect(names).toEqual([]);
  expect(count).toBeGreaterThan(200);
});
