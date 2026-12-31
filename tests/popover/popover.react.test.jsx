// CSS だけの確認。CSS は共通なので、React 版で 1 回だけ動かす
import "@design-css/styles/popover.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Shared } from "./scenes";

// 79d648c: 一覧のスクロールなどで基準のボタンが隠れると、Chromium で Popover も見えなくなった
test("基準のボタンが隠れても、表示したままにする", async () => {
  mount(Shared);
  const button = page.getByRole("button", { name: "左" });
  await button.click();
  await expect.element(page.getByLabelText("検索")).toHaveFocus();
  button.element().parentElement.style.cssText = "height: 0; overflow: hidden";
  // 隠れたことが表示に反映されるのを待つ
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  const content = document.querySelector("dialog:popover-open");
  const { x, y, width, height } = content.getBoundingClientRect();
  expect(content.contains(document.elementFromPoint(x + width / 2, y + height / 2))).toBe(true);
});
