// Table の size の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/button.css";
import "@design-css/styles/table.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Small } from "./scenes";

test("sm は行と見出しが低く、xs のボタンを置いても高さが変わらない。中の表には影響しない", async () => {
  mount(Small);
  const height = (role, name) =>
    page.getByRole(role, { name, exact: true }).element().getBoundingClientRect().height;
  await expect.element(page.getByRole("rowheader", { name: "INV-1" })).toBeVisible();
  expect({
    見出し: height("columnheader", "番号"),
    並べ替えの見出し: height("columnheader", "期限"),
    行: height("rowheader", "INV-1"),
    ボタンのある行: height("rowheader", "INV-2"),
    中の表の見出し: height("columnheader", "明細"),
    中の表の行: height("cell", "1 月分"),
  }).toEqual({
    見出し: 32,
    並べ替えの見出し: 32,
    行: 36,
    ボタンのある行: 36,
    中の表の見出し: 40,
    中の表の行: 48,
  });
});
