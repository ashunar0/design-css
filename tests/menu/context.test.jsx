// 右クリックで開く Menu の細かい条件
import "@design-css/styles/menu.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { putFinger } from "../lib/device";
import { Context } from "./scenes";

const menus = () => document.querySelectorAll('[data-scope="menu"]:popover-open').length;
const row = (name) => page.getByRole("listitem").filter({ hasText: name });

test("入力欄の上では開かず、ブラウザのメニューを残す", async () => {
  mount(Context);
  let prevented;
  addEventListener("contextmenu", (event) => (prevented = event.defaultPrevented), { once: true });
  await page.getByLabelText("請求書のメモ").click({ button: "right" });
  await expect.poll(() => prevented).toBe(false);
  expect(menus()).toBe(0);
});

test("入れ子の項目も選択できる", async () => {
  mount(Context);
  await row("請求書").click({ button: "right", position: { x: 300, y: 8 } });
  await page.getByRole("menuitem", { name: "共有" }).hover();
  await page.getByRole("menuitem", { name: "メール" }).click();
  await expect.element(page.getByRole("status")).toHaveTextContent("請求書をメール");
  await expect.poll(menus).toBe(0);
});

test("画面の右下でも、画面の中に収まる", async () => {
  mount(Context);
  const main = page.getByRole("main").element();
  main.style.cssText += "position: fixed; inset: auto 0 0 auto; width: 400px; height: 150px";
  const box = row("見積書").element().getBoundingClientRect();
  await row("見積書").click({
    button: "right",
    position: { x: box.width - 4, y: Math.min(box.height, innerHeight - box.top) - 4 },
  });
  await expect.poll(menus).toBe(1);
  const inside = () => {
    const { left, right, top, bottom } = document
      .querySelector('[role="menu"]:not([hidden])')
      .getBoundingClientRect();
    return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight;
  };
  await expect.poll(inside).toBe(true);
});

// Shift+F10 とメニューキーは、ブラウザが contextmenu に変える。マウスのボタンではないので button は 0
test("キーボードの contextmenu でも開き、閉じると元の要素に戻る", async () => {
  mount(Context);
  const link = page.getByRole("link", { name: "請求書", exact: true });
  link.element().focus();
  const { left, bottom } = link.element().getBoundingClientRect();
  link.element().dispatchEvent(
    new PointerEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: left,
      clientY: bottom,
    }),
  );
  await expect.poll(menus).toBe(1);
  await expect.element(page.getByRole("menu")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(menus).toBe(0);
  await expect.element(link).toHaveFocus();
});

test("指で長く押すと開き、短く押したときは開かない", async () => {
  mount(Context);
  const { left, top } = row("請求書").element().getBoundingClientRect();
  const lift = await putFinger(left + 300, top + 8);
  await lift();
  await new Promise((resolve) => setTimeout(resolve, 900));
  expect(menus()).toBe(0);
  const liftAgain = await putFinger(left + 300, top + 8);
  await expect.poll(menus).toBe(1);
  await liftAgain();
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(menus()).toBe(1);
});
