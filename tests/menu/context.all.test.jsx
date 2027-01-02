// 右クリックで開く Menu の基本の操作
import "@design-css/styles/dialog.css";
import "@design-css/styles/menu.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Context, ContextDialog, NestedContext } from "./scenes";

const link = (name) => page.getByRole("link", { name, exact: true });
const menus = () => document.querySelectorAll('[data-scope="menu"]:popover-open').length;
const current = () => document.activeElement.querySelector("[data-highlighted]")?.textContent;
/** 開いているメニューの左上の位置 */
const corner = () => {
  const { left, top } = document
    .querySelector('[role="menu"]:not([hidden])')
    .getBoundingClientRect();
  return [Math.round(left), Math.round(top)];
};
const rowAt = (name, x, y) => {
  const { left, top } = link(name).element().closest("li").getBoundingClientRect();
  return [Math.round(left + x), Math.round(top + y)];
};
const row = (name) => page.getByRole("listitem").filter({ hasText: name });

test("右クリックした位置に開き、行の値を渡す", async () => {
  mount(Context);
  await row("見積書").click({ button: "right", position: { x: 300, y: 8 } });
  await expect.poll(menus).toBe(1);
  await expect.poll(corner).toEqual(rowAt("見積書", 300, 8));
  await expect.element(page.getByRole("menu")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(current).toBe("編集");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("status")).toHaveTextContent("見積書を編集");
  await expect.poll(menus).toBe(0);
});

// Safari は、右クリックしたリンクやボタンにフォーカスを置かない
test("リンクを右クリックして開き、Esc で閉じると、リンクに戻る", async () => {
  mount(Context);
  await link("請求書").click({ button: "right" });
  await expect.poll(menus).toBe(1);
  await expect.element(page.getByRole("menu")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(menus).toBe(0);
  await expect.element(link("請求書")).toHaveFocus();
});

test("開いている間に別の行を右クリックすると、そこに開き直す。範囲の外を押すと閉じる", async () => {
  mount(Context);
  await row("請求書").click({ button: "right", position: { x: 300, y: 8 } });
  await expect.poll(menus).toBe(1);
  await expect.poll(corner).toEqual(rowAt("請求書", 300, 8));
  await row("見積書").click({ button: "right", position: { x: 200, y: 8 } });
  await expect.poll(() => [menus(), ...corner()]).toEqual([1, ...rowAt("見積書", 200, 8)]);
  await page.getByRole("menuitem", { name: "編集" }).click();
  await expect.element(page.getByRole("status")).toHaveTextContent("見積書を編集");

  await row("請求書").click({ button: "right", position: { x: 300, y: 8 } });
  await expect.poll(menus).toBe(1);
  await page.getByRole("main").click({ position: { x: 600, y: 300 } });
  await expect.poll(menus).toBe(0);
});

test("中に別の範囲があれば、そちらだけを開く。名前は aria-label で決まり、範囲の文字は名前にしない", async () => {
  mount(NestedContext);
  await page.getByText("カード", { exact: true }).click({ button: "right" });
  await expect.element(page.getByRole("menu", { name: "カードの操作" })).toBeVisible();
  expect(menus()).toBe(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(menus).toBe(0);
  await page.getByText("ページ", { exact: true }).click({ button: "right" });
  await expect.element(page.getByRole("menu", { name: "ページの操作" })).toBeVisible();
  expect(menus()).toBe(1);
});

test("項目から開いた Dialog を閉じると、右クリックする前にフォーカスのあった要素に戻る", async () => {
  mount(ContextDialog);
  const button = page.getByRole("button", { name: "請求書" });
  button.element().focus();
  await button.click({ button: "right" });
  await page.getByRole("menuitem", { name: "削除" }).click();
  const dialog = page.getByRole("dialog", { name: "削除しますか" });
  await expect.element(dialog).toBeVisible();
  await expect.poll(menus).toBe(0);
  await page.getByRole("button", { name: "キャンセル" }).click();
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(button).toHaveFocus();
});
