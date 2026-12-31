// Tabs の基本の操作。React 版と Hono 版に、同じ内容をそれぞれ確かめる
// @import の先は --changed がたどらないので、コンポーネントの CSS を直接読み込む
import "../../packages/styles/components/tabs/tabs.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { Controlled, Refused, Uncontrolled } from "./scenes";

const tab = (name) => page.getByRole("tab", { name });
/** 選択中のタブと、見えている中身 */
const state = () => [
  document.querySelector('[aria-selected="true"]')?.textContent,
  [...document.querySelectorAll('[role="tabpanel"]')]
    .filter((e) => e.checkVisibility())
    .map((e) => e.textContent),
];
const on = (name) => [name, [`${name}の中身`]];

test("クリックで選択し、押したタブにフォーカスを置く（Safari でも）", async () => {
  mount(Uncontrolled);
  await expect.poll(state).toEqual(on("基本情報"));
  await tab("請求書").click();
  await expect.poll(state).toEqual(on("請求書"));
  await expect.element(tab("請求書")).toHaveFocus();
});

test("矢印キー・Home・End で移り、無効なタブは飛ばす", async () => {
  mount(Uncontrolled);
  await tab("請求書").click();
  for (const [key, name] of [
    ["ArrowRight", "メモ"],
    ["ArrowRight", "基本情報"],
    ["ArrowLeft", "メモ"],
    ["Home", "基本情報"],
    ["End", "メモ"],
  ]) {
    await userEvent.keyboard(`{${key}}`);
    await expect.element(tab(name)).toHaveFocus();
    await expect.poll(state).toEqual(on(name));
  }
});

test("使う側が値を持つ", async () => {
  mount(Controlled);
  await tab("請求書").click();
  await expect.element(page.getByRole("status")).toHaveTextContent("invoice");
  await page.getByRole("button", { name: "メモに移動" }).click();
  await expect.poll(state).toEqual(on("メモ"));
});

test("変更を断ると、選択も中身も変わらない", async () => {
  mount(Refused);
  await tab("メモ").click();
  await expect.element(tab("メモ")).toHaveFocus();
  expect(state()).toEqual(on("基本情報"));
});

test("サーバーの HTML から動き始める", async () => {
  const html = await commands.serverHtml("tests/tabs/scenes.jsx", "Uncontrolled");
  expect(html).toContain('aria-selected="true"');
  mount(Uncontrolled, html);
  await tab("請求書").click();
  await expect.poll(state).toEqual(on("請求書"));
});

test("CSS が当たる", async () => {
  mount(Uncontrolled);
  await expect.element(page.getByRole("tablist")).toHaveStyle({ display: "flex" });
});
