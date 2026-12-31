// Tabs の基本の操作。React 版と Hono 版に、同じ内容をそれぞれ確かめる
import "@design-css/styles/tabs.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { on, state, tab } from "./helpers";
import { Uncontrolled } from "./scenes";

test("クリックと矢印キー・Home・End で選択し、フォーカスを置く。無効なタブは飛ばす", async () => {
  mount(Uncontrolled);
  await expect.poll(state).toEqual(on("基本情報"));
  // Safari は、クリックしたボタンにフォーカスを置かないので、コンポーネントが置く
  await tab("請求書").click();
  await expect.element(tab("請求書")).toHaveFocus();
  await expect.poll(state).toEqual(on("請求書"));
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

test("サーバーの HTML から動き始める", async () => {
  const html = await commands.serverHtml("tests/tabs/scenes.jsx", "Uncontrolled");
  mount(Uncontrolled, html);
  await tab("請求書").click();
  await expect.poll(state).toEqual(on("請求書"));
});
