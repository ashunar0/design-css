// カレンダーの操作と読み取り
import { expect } from "vitest";
import { page, userEvent } from "vitest/browser";

export const input = (name) => page.getByRole("textbox", { name, exact: true });
export const trigger = (name) =>
  page.getByRole("button", { name: `${name} カレンダーを開く`, exact: true });
export const button = (name) => page.getByRole("button", { name, exact: true });

export const calendar = () =>
  document.querySelector('[data-scope="date-picker"][data-part="content"]');
export const part = (name) => calendar().querySelector(`[data-part="${name}"]`);
export const title = () => part("view-trigger").textContent;
export const day = (value) =>
  calendar().querySelector(
    `[data-part="table-cell-trigger"][data-value="${value}"]:not([data-outside-range])`,
  );
/** 選択できる日、月、年の文字 */
export const cells = () =>
  [...calendar().querySelectorAll('[data-part="table-cell-trigger"]:not([data-disabled])')].map(
    (cell) => cell.textContent,
  );
/** フォーカスのある日か、部品の名前 */
export const focused = () => {
  const { value, part } = document.activeElement.dataset;
  return value ?? part;
};

/** カレンダーが開き、日にフォーカスが移るまで待つ */
export const opened = async () => {
  await expect.poll(() => calendar()?.contains(document.activeElement)).toBe(true);
  // Zag.js は、外側のクリックの監視を setTimeout で登録する。あとから予約したタイマーを待てば、登録は済んでいる
  await new Promise((resolve) => setTimeout(resolve));
};
export const open = async (name) => {
  await trigger(name).click();
  await opened();
};
/** ボタンにフォーカスを移して、キーを押す */
export const pressTrigger = async (name, keys) => {
  await expect.element(trigger(name)).toBeVisible();
  trigger(name).element().focus();
  await userEvent.keyboard(keys);
  await opened();
};
export const closed = () => expect.poll(calendar).toBeNull();
export const select = (value) => userEvent.click(day(value));

/** 欄に入力して離れる */
export const enter = async (name, text) => {
  await input(name).fill(text);
  input(name).element().blur();
};
