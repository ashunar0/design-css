// 通知の操作と読み取り
import { toaster } from "#ui/toast";
import { afterEach, expect } from "vitest";
import { page, userEvent } from "vitest/browser";

// toaster は 1 つを使い回すので、次のテストに通知を残さない
afterEach(() => void toaster.remove());

export const button = (name) => page.getByRole("button", { name, exact: true });
/** 題名が title の通知 */
export const toast = (title) => page.getByRole("status", { name: title, exact: true });
export const close = (title) => toast(title).getByRole("button", { name: "通知を閉じる" });
export const region = () => document.querySelector('[data-scope="toast"][data-part="group"]');
/** 表示中の通知の題名。新しいものが先 */
export const titles = () =>
  [...document.querySelectorAll('[data-scope="toast"][data-part="root"][data-state="open"]')].map(
    (root) => root.querySelector('[data-part="title"]').textContent,
  );
/** 開いている Dialog の題名。手前のものが後 */
export const dialogs = () =>
  [...document.querySelectorAll("dialog[open]")].map((e) => e.querySelector("h2").textContent);
/** 通知がある場所。Dialog の外なら undefined */
export const placeOf = (element) => element.closest("dialog")?.querySelector("h2").textContent;

/** 開く動きが終わるまで待つ。途中で押すと、通知が動いてマウスから離れる */
export const settled = async (title) => {
  await expect.element(toast(title)).toHaveAttribute("data-mounted");
  await expect.poll(() => document.getAnimations().length).toBe(0);
  return toast(title).element();
};
/** 閉じるまで消えない通知を表示し、id を返す */
export const show = async (title, options) => {
  const id = toaster.create({ title, duration: Infinity, ...options });
  await settled(title);
  return id;
};
/** 前のテストのマウスの位置が通知と重なると、時間が止まる */
export const moveAway = () => userEvent.hover(document.body, { position: { x: 5, y: 5 } });
