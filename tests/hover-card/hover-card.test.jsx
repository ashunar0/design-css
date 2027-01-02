import "@design-css/styles/dialog.css";
import "@design-css/styles/hover-card.css";
import "@design-css/styles/tooltip.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { putFinger } from "../lib/device";
import { Basic, Controlled, Delayed, InDialog, WithTooltip } from "./scenes";

const link = (name) => page.getByRole("link", { name, exact: true });
const shown = () =>
  [...document.querySelectorAll('[data-scope="hover-card"]:popover-open')].map((e) =>
    e.getAttribute("aria-label"),
  );
const moveAway = () => page.getByRole("main").hover({ position: { x: 380, y: 380 } });
const frames = async (count) => {
  for (let frame = 0; frame < count; frame++) await new Promise(requestAnimationFrame);
};

test("一度に 1 つだけ表示する", async () => {
  mount(Basic);
  await moveAway();
  await link("佐藤").hover();
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await link("鈴木").hover();
  await expect.poll(shown).toEqual(["鈴木の情報"]);
});

test("リンクを押すと消え、マウスが乗ったままでも表示し直さない", async () => {
  mount(Basic);
  await moveAway();
  await link("佐藤").hover();
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await link("佐藤").click();
  await expect.poll(shown).toEqual([]);
  await frames(5);
  expect(shown()).toEqual([]);
});

test("タッチでは表示しない", async () => {
  mount(Basic);
  const { x, y } = link("佐藤").element().getBoundingClientRect();
  const lift = await putFinger(x + 3, y + 3);
  await frames(5);
  expect(shown()).toEqual([]);
  await lift();
  await frames(5);
  expect(shown()).toEqual([]);
});

test("離れてから閉じるまでの間に中へ移すと、消えない", async () => {
  mount(Delayed);
  await moveAway();
  await link("佐藤").hover();
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await moveAway();
  await page.getByText("経理部").hover();
  // 閉じないことを確認するので、閉じるまでの時間を待つ
  await new Promise((resolve) => setTimeout(resolve, 1600));
  expect(shown()).toEqual(["佐藤の情報"]);
});

// キーボードで中を操作している間に、ページのスクロールなどでマウスが外れても、閉じない
test("キーボードで中を操作している間は、マウスが離れても消えない", async () => {
  mount(Basic);
  await link("佐藤").hover();
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await link("佐藤にメール").hover();
  link("佐藤").element().focus();
  await userEvent.keyboard("{Tab}");
  await expect.element(link("佐藤にメール")).toHaveFocus();
  await moveAway();
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(shown()).toEqual(["佐藤の情報"]);
});

test("中の文字を押しても消えない。文字をドラッグして外に出ると、離したときに消える", async () => {
  mount(Basic);
  await moveAway();
  await link("佐藤").hover();
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  link("佐藤").element().focus();
  await page.getByText("経理部").first().click();
  await frames(3);
  expect(shown()).toEqual(["佐藤の情報"]);
  const content = document.querySelector('[data-scope="hover-card"]:popover-open');
  const send = (target, type, buttons) =>
    target.dispatchEvent(new PointerEvent(type, { pointerType: "mouse", buttons, bubbles: true }));
  // React は pointerout、Hono は pointerleave を見る
  for (const type of ["pointerout", "pointerleave"]) send(content, type, 1);
  await frames(5);
  expect(shown()).toEqual(["佐藤の情報"]);
  send(window, "pointerup", 0);
  await expect.poll(shown).toEqual([]);
});

test("Dialog の中で、中を操作しているときの Esc は、Dialog を閉じない", async () => {
  mount(InDialog);
  const dialog = page.getByRole("dialog", { name: "承認者" });
  await expect.element(dialog).toBeVisible();
  page.getByRole("button", { name: "前のボタン" }).element().focus();
  await userEvent.keyboard("{Tab}");
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await userEvent.keyboard("{Tab}");
  await expect.element(link("佐藤にメール")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(shown).toEqual([]);
  await expect.element(dialog).toBeVisible();
  await expect.element(link("佐藤")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog).not.toBeInTheDocument();
});

test("中のボタンで Tooltip を表示しても、消えない", async () => {
  mount(WithTooltip);
  await moveAway();
  await link("佐藤").hover();
  const tooltip = () => document.querySelectorAll('[role="tooltip"]:popover-open').length;
  await page.getByRole("button", { name: "コピー" }).hover();
  await expect.poll(tooltip).toBe(1);
  await frames(5);
  expect(shown()).toHaveLength(1);
});

test("開閉を使う側が持てる", async () => {
  mount(Controlled);
  await moveAway();
  await link("佐藤").hover();
  await expect.element(page.getByRole("status")).toHaveTextContent("表示中");
  await expect.poll(shown).toEqual(["佐藤の情報"]);
  await moveAway();
  await expect.element(page.getByRole("status")).toHaveTextContent("非表示");
  await expect.poll(shown).toEqual([]);
});
