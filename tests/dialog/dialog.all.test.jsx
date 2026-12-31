// Dialog の基本の操作
import "@design-css/styles/button.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Comment, NonModal } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const opened = () => document.querySelectorAll("dialog[open]").length;
/** 背面を押して閉じる。開いた直後の 0.5 秒はダブルクリックとみなして無視するので、閉じるまで押す */
const clickOutside = () =>
  expect
    .poll(
      async () => {
        await page.elementLocator(document.documentElement).click({ position: { x: 5, y: 5 } });
        return opened();
      },
      { timeout: 5000 },
    )
    .toBe(0);

test("開くと指定した欄にフォーカスが移り、× で閉じるとボタンに戻る", async () => {
  mount(Comment);
  await button("コメントを追加").click();
  // 中身を 2 回作ると、1 回目に移したフォーカスが失われる
  await expect.element(page.getByLabelText("内容")).toHaveFocus();
  await userEvent.keyboard("abc");
  await expect.element(page.getByLabelText("内容")).toHaveValue("abc");
  await button("閉じる").click();
  await expect.poll(opened).toBe(0);
  await expect.element(button("コメントを追加")).toHaveFocus();
});

test("Esc と背面のクリックで閉じ、ボタンにフォーカスが戻る", async () => {
  mount(Comment);
  for (const close of [() => userEvent.keyboard("{Escape}"), clickOutside]) {
    await button("コメントを追加").click();
    await expect.element(page.getByLabelText("内容")).toHaveFocus();
    await close();
    await expect.poll(opened).toBe(0);
    await expect.element(button("コメントを追加")).toHaveFocus();
  }
});

test("モーダルでない Dialog も、Esc で閉じる", async () => {
  mount(NonModal);
  await button("メモを追加").click();
  await page.getByLabelText("内容").click();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toBe(0);
  await expect.element(button("メモを追加")).toHaveFocus();
});
