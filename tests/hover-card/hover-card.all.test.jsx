// HoverCard の基本の操作
import "@design-css/styles/hover-card.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Basic } from "./scenes";

const link = (name) => page.getByRole("link", { name, exact: true });
const shown = () =>
  [...document.querySelectorAll('[data-scope="hover-card"]:popover-open')].map((e) =>
    e.getAttribute("aria-label"),
  );
const moveAway = () => page.getByRole("main").hover({ position: { x: 380, y: 380 } });
// Mac の Safari は、標準では Tab でリンクに移らない
const TAB = navigator.vendor.startsWith("Apple") ? "{Alt>}{Tab}{/Alt}" : "{Tab}";

test("マウスを乗せると表示し、中に移しても消えず、離れると消える", async () => {
  mount(Basic);
  await moveAway();
  await link("佐藤").hover();
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await link("佐藤にメール").hover();
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  expect(shown()).toEqual(["佐藤の情報"]);
  await moveAway();
  await expect.poll(shown).toEqual([]);
});

test("Tab でフォーカスすると表示し、中のリンクに移れる。Esc で消してリンクに戻り、表示し直さない", async () => {
  mount(Basic);
  await moveAway();
  await page.getByRole("button", { name: "前のボタン" }).click();
  await moveAway();
  await userEvent.keyboard(TAB);
  await expect.element(link("佐藤")).toHaveFocus();
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await userEvent.keyboard(TAB);
  await expect.element(link("佐藤にメール")).toHaveFocus();
  expect(shown()).toEqual(["佐藤の情報"]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(shown).toEqual([]);
  await expect.element(link("佐藤")).toHaveFocus();
  for (let frame = 0; frame < 5; frame++) await new Promise(requestAnimationFrame);
  expect(shown()).toEqual([]);
});

test("中からさらに Tab で進むと消え、次のリンクに移る", async () => {
  mount(Basic);
  await moveAway();
  await page.getByRole("button", { name: "前のボタン" }).click();
  await moveAway();
  await userEvent.keyboard(TAB);
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await userEvent.keyboard(TAB);
  await userEvent.keyboard(TAB);
  await expect.element(link("鈴木")).toHaveFocus();
  await expect.poll(shown).toEqual(["鈴木の情報"]);
});
