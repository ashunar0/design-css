// Drawer のキーボードの操作
import "@design-css/styles/button.css";
import "@design-css/styles/drawer.css";
import "@design-css/styles/input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Form, Placements } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });

test("開くと最初の欄にフォーカスが移り、見出しが名前になる", async () => {
  mount(Placements);
  await button("標準").click();
  const drawer = page.getByRole("dialog", { name: "標準" });
  await expect.element(drawer).toBeVisible();
  await expect.element(drawer.getByRole("textbox", { name: "名前" })).toHaveFocus();
});

test("Tab を押し続けても、後ろのページの要素にフォーカスが移らない", async () => {
  mount(Form);
  await button("経費を登録").click();
  const drawer = page.getByRole("dialog", { name: "経費の登録" });
  await expect.element(button("閉じる")).toHaveFocus();
  const visited = [];
  for (let count = 0; count < 12; count++) {
    await userEvent.tab();
    const focused = document.activeElement;
    // 末尾のあとは、ブラウザの画面を経由するので、body になることがある
    if (focused !== document.body) visited.push(focused);
  }
  expect(visited.filter((e) => !drawer.element().contains(e))).toEqual([]);
  expect(new Set(visited).size).toBeGreaterThan(4);
});
