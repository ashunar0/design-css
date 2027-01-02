// TreeView の基本の操作
import "@design-css/styles/tree-view.css";
import "@design-css/styles/dialog.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { pressLikeSafari } from "../lib/composition";
import { Basic, Expanded, Lazy, Multiple, Rename, RenameInDialog, Selected } from "./scenes";

const item = (name) => page.getByRole("treeitem", { name, exact: true });
const output = () => document.querySelector("output").textContent;
const visible = () =>
  [...document.querySelectorAll('[role="treeitem"]')]
    .filter((element) => element.checkVisibility())
    .map((element) => element.textContent);
const press = (keys) => userEvent.keyboard(keys);

test("矢印キーで移り、→ で開いて中に移り、← で親に戻って閉じる。無効な項目は飛ばす", async () => {
  mount(Basic);
  item("Expense").element().focus();
  await press("{ArrowRight}");
  await expect.element(item("Expense")).toHaveAttribute("aria-expanded", "true");
  await expect.poll(visible).toEqual(["Expense", "Travel", "Supplies", "Closed", "Sales", "Misc"]);
  await press("{ArrowRight}");
  await expect.element(item("Travel")).toHaveFocus();
  await press("{ArrowDown}");
  await expect.element(item("Supplies")).toHaveFocus();
  await press("{ArrowDown}");
  await expect.element(item("Sales")).toHaveFocus();
  await press("{ArrowUp}{ArrowLeft}");
  await expect.element(item("Expense")).toHaveFocus();
  await press("{ArrowLeft}");
  await expect.element(item("Expense")).toHaveAttribute("aria-expanded", "false");
  await press("{End}");
  await expect.element(item("Misc")).toHaveFocus();
  await press("{Home}");
  await expect.element(item("Expense")).toHaveFocus();
});

test("文字を入力すると、その文字で始まる項目に移る", async () => {
  mount(Basic);
  item("Expense").element().focus();
  await press("m");
  await expect.element(item("Misc")).toHaveFocus();
  expect(output()).toBe("");
});

test("クリックと Enter で選択し、子を持つ項目は開閉する。無効な項目は選択できない", async () => {
  mount(Basic);
  await item("Sales").click();
  await expect.poll(output).toBe("sales");
  await expect.element(item("Sales")).toHaveAttribute("aria-expanded", "true");
  await item("Domestic").click();
  await expect.poll(output).toBe("domestic");
  await expect.element(item("Domestic")).toHaveAttribute("aria-selected", "true");
  await item("Closed").click({ force: true });
  expect(output()).toBe("domestic");
  item("Misc").element().focus();
  await press("{Enter}");
  await expect.poll(output).toBe("misc");
});

test("複数選択では、Ctrl で 1 つずつ、Shift で範囲を選択し、Ctrl+A で見えている項目をすべて選択する", async () => {
  mount(Multiple);
  await expect.element(page.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
  await item("Supplies").click();
  await item("Misc").click({ modifiers: ["ControlOrMeta"] });
  await expect.poll(output).toBe("supplies,misc");
  item("Supplies").element().focus();
  await press("{Shift>}{ArrowUp}{/Shift}");
  await expect.poll(output).toBe("supplies,misc,travel");
  await press("{Control>}a{/Control}");
  await expect.poll(output).toBe("expense,travel,supplies,sales,misc");
});

test("Tab では、選択中の項目に 1 回で移る", async () => {
  mount(Selected);
  page.getByRole("button", { name: "前" }).element().focus();
  const stops = () =>
    [...document.querySelectorAll('[role="treeitem"][tabindex="0"]')].map((e) => e.textContent);
  await expect.poll(stops).toEqual(["Train"]);
});

test("フォーカスした項目が閉じた中に入っても、ツリーに Tab で移れる", async () => {
  mount(Expanded);
  item("Supplies").element().focus();
  await page.getByRole("button", { name: "すべて閉じる" }).click();
  await expect.poll(visible).toEqual(["Expense", "Closed", "Sales", "Misc"]);
  await expect.element(item("Expense")).toHaveAttribute("tabindex", "0");
});

test("開いたときに子を読み込む。失敗すると閉じたままで、もう一度開くと読み込み直す", async () => {
  mount(Lazy);
  await expect.element(item("Sales")).toHaveAttribute("aria-expanded", "false");
  await item("Sales").click();
  await expect.element(item("Sales")).toHaveAttribute("aria-busy", "true");
  await expect.element(item("Sales")).not.toHaveAttribute("aria-busy");
  await expect.element(item("Sales")).toHaveAttribute("aria-expanded", "false");
  await item("Sales").click();
  await expect.element(item("Sales 2")).toBeVisible();
  // 閉じて開き直しても、もう読み込まない
  await item("Sales").click();
  await item("Sales").click();
  await expect.element(item("Sales 2")).toBeVisible();
});

const input = () => page.getByRole("textbox", { name: "名前" });

test("F2 で名前を変更し、Enter で確定する。変換を確定する Enter では終わらない", async () => {
  mount(Rename);
  item("見積書").element().focus();
  await press("{F2}");
  await expect.element(input()).toHaveFocus();
  await expect.element(input()).toHaveValue("見積書");
  await input().fill("見積書 2");
  pressLikeSafari(input().element(), "Enter");
  await expect.element(input()).toBeVisible();
  await press("{Enter}");
  await expect.element(item("見積書 2")).toBeVisible();
  await expect.element(input()).not.toBeInTheDocument();
});

test("ほかの入力欄を押すと確定し、フォーカスは押した欄に残る。空なら元の名前に戻る", async () => {
  mount(Rename);
  const memo = page.getByRole("textbox", { name: "メモ" });
  item("請求書").element().focus();
  await press("{F2}");
  await expect.element(input()).toHaveFocus();
  await input().fill("領収書");
  await memo.click();
  await expect.element(item("領収書")).toBeVisible();
  await new Promise((resolve) => setTimeout(resolve, 100));
  await expect.element(memo).toHaveFocus();
  item("領収書").element().focus();
  await press("{F2}");
  await expect.element(input()).toHaveFocus();
  await input().fill("");
  await memo.click();
  await expect.element(item("領収書")).toBeVisible();
  await expect.element(input()).not.toBeInTheDocument();
});

test("Dialog の中で、名前の変更を Esc でやめても、Dialog は閉じない", async () => {
  mount(RenameInDialog);
  await page.getByRole("button", { name: "開く" }).click();
  await expect.element(item("見積書")).toBeVisible();
  item("見積書").element().focus();
  await press("{F2}");
  await expect.element(input()).toHaveFocus();
  await press("{Escape}");
  await expect.element(item("見積書")).toHaveFocus();
  await new Promise((resolve) => setTimeout(resolve, 100));
  await expect.element(page.getByRole("dialog")).toBeVisible();
});
