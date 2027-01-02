import "@design-css/styles/command.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { compose, confirm, pressWhileComposing } from "../lib/composition";
import { Basic, Many } from "./scenes";

const input = page.getByRole("combobox");
const highlighted = () => document.querySelector("[data-highlighted]")?.textContent;
const list = () => document.querySelector('[role="listbox"]');

test("変換中の文字でも絞り込み、変換中の矢印キーと Enter では動かない", async () => {
  mount(Basic);
  await input.click();
  await compose("しんせい");
  await expect.poll(() => list().querySelectorAll('[role="option"]').length).toBe(2);
  await pressWhileComposing("ArrowDown");
  await pressWhileComposing("Enter");
  expect(highlighted()).toContain("経費を申請");
  await confirm("申請");
  expect(document.querySelector("output").textContent).toBe("");
  await expect.element(input).toHaveValue("申請");
});

test("矢印キーで移った項目が見えるようにスクロールし、動かしていないマウスの下の項目には移らない", async () => {
  mount(Many);
  await input.click();
  await page.getByRole("option", { name: "項目 3", exact: true }).hover();
  await expect.poll(highlighted).toBe("項目 3");
  await userEvent.keyboard("{ArrowDown>20/}");
  await expect.poll(highlighted).toBe("項目 23");
  const isVisible = () => {
    const item = document.querySelector("[data-highlighted]").getBoundingClientRect();
    const { top, bottom } = list().getBoundingClientRect();
    return item.top >= top && item.bottom <= bottom;
  };
  expect(isVisible()).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(highlighted()).toBe("項目 23");
  await userEvent.keyboard("{End}");
  await expect.poll(highlighted).toBe("項目 60");
  expect(isVisible()).toBe(true);
  await userEvent.keyboard("{Home}");
  await expect.poll(() => list().scrollTop).toBe(0);
});

test("Enter を押し続けても、1 回だけ選択する", async () => {
  mount(Basic);
  await input.click();
  await userEvent.keyboard("{Enter>5/}");
  await expect.poll(() => document.querySelector("output").textContent).toBe("new");
});

test("グループには見出しの名前が付く。キーは名前の右に並ぶ", async () => {
  mount(Basic);
  await expect.element(page.getByRole("group", { name: "ページ" })).toBeVisible();
  expect(document.querySelectorAll('[role="option"] kbd')).toHaveLength(2);
});
