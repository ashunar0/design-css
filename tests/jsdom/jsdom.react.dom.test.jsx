// @vitest-environment jsdom
// 使う側のテストで、画面に置いただけで失敗しないことの確認。使う側は jsdom を使うことが多い。
// 5f440aa: jsdom には showPopover や ResizeObserver などがなく、コンポーネントが描画の中で呼ぶと、画面全体が表示されなくなった
import { Toaster, toaster } from "@design-css/react";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { App } from "../../demo/app";

test.each([
  ["確認画面の全体", "parts"],
  ["見本の画面", "invoices"],
])("%s を表示できる", async (_, name) => {
  expect(navigator.userAgent).toContain("jsdom");
  const root = mount(() => (
    <App initialPage={name} initialDesign="template" initialTheme="light" />
  ));
  await expect.poll(() => root.querySelectorAll("[data-scope]").length).toBeGreaterThan(20);
  // jsdom は <search> を知らないので、React が警告する
  const { calls } = console.error.mock;
  calls.splice(0, calls.length, ...calls.filter((call) => !call.includes("search")));
});

test("Toast を表示できる", async () => {
  mount(Toaster);
  toaster.create({ title: "保存しました" });
  await expect.poll(() => document.body.textContent).toContain("保存しました");
});
