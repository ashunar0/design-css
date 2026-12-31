// Select や Menu などの一覧の位置
import "@design-css/styles/dialog.css";
import "@design-css/styles/menu.css";
import "@design-css/styles/select.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { watchFirstPlace } from "./first-place";
import { InDialog, Lists, Opened } from "./scenes";

const person = page.getByRole("combobox", { name: "担当者" });
const list = () => document.querySelector('[data-part="positioner"]:popover-open');
/** 欄から見た一覧の位置。左端の差と、欄の下端からの距離 */
const offset = () => {
  if (!list()) return "閉じている";
  const [field, box] = [person.element(), list()].map((e) => e.getBoundingClientRect());
  return [Math.round(box.left - field.left), Math.round(box.top - field.bottom)];
};
const BELOW = [0, 8];

// 5e45c71: 前の位置に表示し、マウスの下の項目が反応した
test.each([
  ["Select", person],
  ["Menu", page.getByRole("button", { name: "操作" })],
])("%s を開き直したとき、前の位置に表示しない", async (_, trigger) => {
  mount(Lists);
  const places = watchFirstPlace();
  for (let count = 0; count < 2; count++) {
    await trigger.click();
    await expect.poll(() => list()?.getBoundingClientRect().top).toBeGreaterThan(0);
    await userEvent.keyboard("{Escape}");
    await expect.poll(list).toBeNull();
  }
  expect(places).toEqual(["画面の外", "画面の外"]);
});

test("最初から開いている場合も、閉じてすぐ開いた場合も、欄の下に表示する", async () => {
  mount(Opened);
  await expect.poll(offset).toEqual(BELOW);
  const places = watchFirstPlace();
  page.getByRole("button", { name: "閉じてすぐ開く" }).element().click();
  await expect.poll(() => places).toHaveLength(1);
  await expect.poll(offset).toEqual(BELOW);
});

test("Dialog が開くアニメーションの途中で開いても、終わったあとに位置がずれない", async () => {
  mount(InDialog);
  await page.getByRole("button", { name: "編集" }).click();
  person.element().click();
  await expect.poll(list).not.toBeNull();
  const dialog = document.querySelector("dialog");
  expect(dialog.getAnimations()).not.toEqual([]);
  await expect.poll(() => dialog.getAnimations()).toEqual([]);
  await expect.poll(offset).toEqual(BELOW);
});
