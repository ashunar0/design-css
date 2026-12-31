// Combobox のテストで使う操作
import { expect, onTestFinished } from "vitest";
import { page, userEvent } from "vitest/browser";

export const input = (name = "氏名") => page.getByRole("combobox", { name });
export const option = (name) => page.getByRole("option", { name });
/** 入力欄の文字と、開いているか */
export const state = (name) => {
  const element = input(name).element();
  return [element.value, element.getAttribute("aria-expanded") === "true"];
};
const visible = (selector) =>
  [...document.querySelectorAll(selector)]
    .filter((e) => e.checkVisibility())
    .map((e) => e.textContent);
/** 表示している候補 */
export const options = () => visible('[role="option"]');
/** 強調している候補 */
export const highlighted = () => visible('[role="option"][data-highlighted]');
/** 入力欄の文字を置き換える。空にしてから入力すると、そこで選択が解除されてしまう */
export const type = (text, name) => userEvent.fill(input(name), text);
/** 入力して、候補が強調されるまで待つ */
export const search = async (text, expected, name) => {
  await type(text, name);
  await expect.poll(highlighted).toEqual([expected]);
};
/** 次のフレームを遅らせる。Zag.js が次のフレームで行う処理の前に、次の操作が届くようにする */
export function slowFrames(ms) {
  const original = window.requestAnimationFrame;
  const restore = () => (window.requestAnimationFrame = original);
  window.requestAnimationFrame = (run) => setTimeout(() => run(performance.now()), ms);
  onTestFinished(restore);
  return restore;
}
