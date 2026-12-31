import "@design-css/styles/dialog.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Corner } from "./scenes";

const opened = () => document.querySelectorAll("dialog[open]").length;

// a0eaa10: ダブルクリックの 2 回目が背面を押したことになり、開いてすぐ閉じた
test("開くボタンをダブルクリックしても開いたままで、あとから背面を押すと閉じる", async () => {
  mount(Corner);
  await page.getByRole("button", { name: "開く" }).dblClick();
  expect(opened()).toBe(1);
  // 0.5 秒が過ぎるまでは、ダブルクリックとみなして閉じない
  await expect
    .poll(
      async () => {
        await page.elementLocator(document.documentElement).click({ position: { x: 5, y: 5 } });
        return opened();
      },
      { timeout: 5000 },
    )
    .toBe(0);
});
