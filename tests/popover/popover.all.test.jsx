// Popover の基本の操作
import "@design-css/styles/popover.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { Basic, Closable, Shared } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const opened = () => document.querySelectorAll("dialog:popover-open").length;
// Mac の Safari は、標準では Tab でボタンに移らない
const tab = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";

test("開くと中にフォーカスが移り、Esc で閉じるとボタンに戻る", async () => {
  mount(Basic);
  await button("条件").click();
  await expect.element(page.getByLabelText("取引先")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toBe(0);
  await expect.element(button("条件")).toHaveFocus();
});

test("外側のクリックで閉じても、ボタンにフォーカスが戻る", async () => {
  mount(Basic);
  await button("条件").click();
  await expect.element(page.getByLabelText("取引先")).toHaveFocus();
  await page.getByRole("main").click({ position: { x: 500, y: 500 } });
  await expect.poll(opened).toBe(0);
  await expect.element(button("条件")).toHaveFocus();
});

test("開いたままボタンを押すと閉じ、開き直さない", async () => {
  mount(Basic);
  await button("条件").click();
  await expect.element(page.getByLabelText("取引先")).toHaveFocus();
  await button("条件").click();
  await expect.poll(opened).toBe(0);
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  expect(opened()).toBe(0);
  await expect.element(button("条件")).toHaveFocus();
});

test("中でフォーカスを移しても閉じず、中の閉じるボタンで閉じるとボタンに戻る", async () => {
  mount(Closable);
  await button("条件").click();
  await expect.element(page.getByLabelText("取引先")).toHaveFocus();
  await userEvent.keyboard(tab);
  await expect.element(button("適用")).toHaveFocus();
  expect(opened()).toBe(1);
  await button("適用").click();
  await expect.poll(opened).toBe(0);
  await expect.element(button("条件")).toHaveFocus();
});

// ブラウザが popovertarget で閉じるのは、button だけ
test("CloseTrigger にリンクを渡しても閉じ、ボタンに戻る", async () => {
  mount(Closable);
  await button("条件").click();
  await expect.element(page.getByLabelText("取引先")).toHaveFocus();
  await page.getByRole("link", { name: "一覧へ" }).click();
  await expect.poll(opened).toBe(0);
  await expect.element(button("条件")).toHaveFocus();
});

test("Tab で外へ移ると閉じ、移った先にフォーカスが残る", async () => {
  mount(Basic);
  await button("条件").click();
  await expect.element(page.getByLabelText("取引先")).toHaveFocus();
  await userEvent.keyboard(tab);
  await expect.poll(opened).toBe(0);
  await expect.element(button("条件")).toHaveAttribute("aria-expanded", "false");
  await expect.element(button("次のボタン")).toHaveFocus();
});

// 0a454a2・14629a7: 開いている間だけ描画した Popover を閉じると、押したボタンに戻らなかった
test("開いている間だけ描画した Popover を閉じると、押したボタンに戻る", async () => {
  mount(Shared);
  await button("左").click();
  await expect.element(page.getByLabelText("検索")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toBe(0);
  await expect.element(button("左")).toHaveFocus();
});

test("開いたまま別のボタンを押すと、そのボタンの近くに移り、閉じるとそこに戻る", async () => {
  mount(Shared);
  await button("左").click();
  await expect.element(page.getByLabelText("検索")).toHaveFocus();
  await button("右").click();
  await expect
    .poll(() => {
      const content = document.querySelector("dialog:popover-open");
      const anchor = button("右").element().getBoundingClientRect();
      return content && Math.round(content.getBoundingClientRect().left - anchor.left);
    })
    .toBe(0);
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toBe(0);
  await expect.element(button("右")).toHaveFocus();
});
