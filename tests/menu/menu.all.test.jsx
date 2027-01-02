// Menu の基本の操作
import "@design-css/styles/menu.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Nested } from "./scenes";

const trigger = page.getByRole("button", { name: "操作" });
/** 開いているメニューの数と、強調している項目 */
const state = () => [
  document.querySelectorAll('[data-scope="menu"]:popover-open').length,
  [...document.querySelectorAll(":popover-open > * > [data-highlighted]")].map((e) =>
    e.textContent.trim(),
  ),
];
/** フォーカスのあるメニューの、強調している項目。キーは、フォーカスのあるメニューに届く */
const current = () => document.activeElement.querySelector("[data-highlighted]")?.textContent;

test("↓ と Enter で項目を選択すると、処理を呼んで閉じ、ボタンに戻る", async () => {
  mount(Nested);
  await trigger.click();
  await expect.element(page.getByRole("menu")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(state).toEqual([1, ["編集"]]);
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("status")).toHaveTextContent("編集");
  await expect.poll(state).toEqual([0, []]);
  await expect.element(trigger).toHaveFocus();
});

test("入れ子を → で開き、← で戻る。選択すると、すべて閉じる", async () => {
  mount(Nested);
  await trigger.click();
  await expect.element(page.getByRole("menu")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(current).toBe("編集");
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(current).toBe("共有");
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(current).toBe("メール");
  expect(state()).toEqual([2, ["共有", "メール"]]);
  await userEvent.keyboard("{ArrowLeft}");
  await expect.poll(state).toEqual([1, ["共有"]]);
  // 閉じた直後は、フォーカスがまだ親のメニューに戻っていない。その間に押したキーは無視される
  await expect.element(page.getByRole("menu")).toHaveFocus();
  expect(current()).toBe("共有");
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(current).toBe("メール");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("status")).toHaveTextContent("メール");
  await expect.poll(state).toEqual([0, []]);
  await expect.element(trigger).toHaveFocus();
});
