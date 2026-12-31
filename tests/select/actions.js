// Select のテストで使う操作
import { page, userEvent } from "vitest/browser";

export const select = (name) => page.getByRole("combobox", { name });
export const option = (name) => page.getByRole("option", { name });
export const button = (name) => page.getByRole("button", { name });
/** 表示している文字と、開いているか */
export const state = (name) => {
  const trigger = select(name).element();
  return [trigger.textContent, trigger.getAttribute("aria-expanded") === "true"];
};
export const choose = async (name, item) => {
  await select(name).click();
  await option(item).click();
};
/** フォームが送信する値 */
export const values = () =>
  [...new FormData(document.querySelector("form"))].map((pair) => pair.join("=")).join("&");
/** 画面の左上の端を押す */
export const clickCorner = () =>
  userEvent.click(document.documentElement, { position: { x: 2, y: 2 }, force: true });
