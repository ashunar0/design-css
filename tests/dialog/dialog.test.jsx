// Dialog の細かい条件
import "@design-css/styles/button.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Comment, Controlled, Nested, Refused } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
/** 開いている Dialog の題名 */
const opened = () =>
  [...document.querySelectorAll("dialog[open]")].map((e) => e.querySelector("h2").textContent);

// 377956e: 閉じるアニメーションの途中で開き直すと、前に入力した値が残っていた
test("閉じる途中で開き直しても、入力欄が最初の値に戻る", async () => {
  mount(Comment);
  const input = page.getByLabelText("内容");
  await button("コメントを追加").click();
  await input.fill("前の値");
  document.querySelector("dialog").style.transitionDuration = "5s";
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual([]);
  // まだ見えている間は、入力した値を残す
  expect(document.querySelector("dialog").checkVisibility()).toBe(true);
  await expect.element(input).toHaveValue("前の値");
  button("コメントを追加").element().click();
  await expect.element(input).toHaveValue("");
  await expect.element(input).toHaveFocus();
});

test("閉じるのを断ると、ブラウザが直接閉じた場合も開いたままになる", async () => {
  mount(Refused);
  const count = page.getByRole("status");
  await button("送信").click();
  await userEvent.keyboard("{Escape}");
  await expect.element(count).toHaveTextContent("1");
  expect(opened()).toEqual(["送信中"]);
  await button("ブラウザが閉じる").click();
  await expect.element(count).toHaveTextContent("2");
  await expect.poll(opened).toEqual(["送信中"]);
  expect(document.querySelector("dialog").matches(":modal")).toBe(true);
  await button("中断").click();
  await expect.poll(opened).toEqual([]);
});

test("入れ子では Esc で内側だけを閉じ、フォーカスが順に戻る", async () => {
  mount(Nested);
  await button("外側を開く").click();
  await button("内側を開く").click();
  await expect.element(button("内側のボタン")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual(["外側"]);
  await expect.element(button("内側を開く")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual([]);
  await expect.element(button("外側を開く")).toHaveFocus();
});

// Hono 版で、ボタンの処理の登録が次のフレームまで遅れ、開いているのに open が false のままになった
test("描画の直後に開くボタンを押しても、open が true になる", async () => {
  const pressed = new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      const trigger = document.querySelector("button");
      if (!trigger) return;
      observer.disconnect();
      trigger.click();
      resolve();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  mount(Controlled);
  await pressed;
  await expect.element(page.getByRole("status")).toHaveTextContent("開いている");
  expect(opened()).toEqual(["詳細"]);
});
