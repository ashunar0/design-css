// React 版だけの確認。React は、画面を更新している間に移ったフォーカスを onFocus に渡さない
import "@design-css/styles/button.css";
import "@design-css/styles/combobox.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/select.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { AfterSelect, fetching } from "./scenes";

// 14629a7: 開いている間だけ描画した Dialog を閉じたあと、Select と Combobox がキーに反応しなかった
test.each([
  ["Select", "処理", "差し戻し"],
  ["Combobox", "担当者", "佐藤"],
])("%s に戻ったあと、キーで開く", async (_, name, option) => {
  mount(AfterSelect);
  const field = page.getByRole("combobox", { name });
  await field.click();
  await page.getByRole("option", { name: option }).click();
  await expect.element(field).toHaveFocus();
  fetching.finish();
  await page.getByRole("button", { name: "完了" }).click();
  await expect.element(field).toHaveFocus();
  await expect.element(field).toHaveAttribute("aria-expanded", "false");
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(page.getByRole("option", { name: option })).toBeVisible();
});
