// Select のテストで使う操作
import { page } from "vitest/browser";

export const select = (name) => page.getByRole("combobox", { name });
export const option = (name) => page.getByRole("option", { name });
/** 表示している文字と、開いているか */
export const state = (name) => {
  const trigger = select(name).element();
  return [trigger.textContent, trigger.getAttribute("aria-expanded") === "true"];
};
export const choose = async (name, item) => {
  await select(name).click();
  await option(item).click();
};
