import "@design-css/styles/button.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { MovedByUser } from "./scenes";

test("閉じるのと同時に使う側がフォーカスを移すと、ボタンには戻さない", async () => {
  mount(MovedByUser);
  await page.getByRole("button", { name: "編集" }).click();
  await page.getByRole("button", { name: "完了" }).click();
  await expect.poll(() => document.querySelector("dialog")).toBeNull();
  await expect.element(page.getByLabelText("番号")).toHaveFocus();
});
