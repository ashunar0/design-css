// Avatar の画像の遅延読み込み。読み込む前の状態の伝え方は、ブラウザで違う可能性がある
import "@design-css/styles/avatar.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { commands, page } from "vitest/browser";
import { LazyFromServer, LazyInBrowser } from "./scenes";

/** 表示している文字と、画像の幅。画像の要素がなければ null */
const state = (name) => {
  const avatar = page.getByTestId(name).query();
  return [avatar?.textContent, avatar?.querySelector("img")?.naturalWidth ?? null];
};

test.each([
  ["ブラウザで描いた", LazyInBrowser],
  ["サーバーの HTML から動き始めた", LazyFromServer],
])("%s画像を、画面に近づくまで読み込まず、見えたら文字から切り替える", async (_, Scene) => {
  window.scrollTo(0, 0);
  const html =
    Scene === LazyFromServer
      ? await commands.serverHtml("tests/avatar/scenes.jsx", "LazyFromServer")
      : undefined;
  mount(Scene, html);
  // 遅延を指定しない画像は、画面の外でも読み込む。その間に、遅延した画像を失敗と判定しない
  await expect.poll(() => state("standard")).toEqual(["", 8]);
  expect([state("lazy"), state("broken")]).toEqual([
    ["佐", 0],
    ["鈴", 0],
  ]);
  page.getByTestId("lazy").element().scrollIntoView();
  await expect.poll(() => state("lazy")).toEqual(["", 8]);
  await expect.poll(() => state("broken")).toEqual(["鈴", null]);
});
