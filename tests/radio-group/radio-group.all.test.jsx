// RadioGroup の基本の操作
import "@design-css/styles/radio-group.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Basic } from "./scenes";

test("クリックと矢印キーで選択する", async () => {
  mount(Basic);
  const plan = (name) =>
    page.getByRole("radiogroup", { name: "プラン" }).getByRole("radio", { name });
  await expect.element(plan("無料")).toBeChecked();
  await plan("月払い").click();
  await expect.element(plan("月払い")).toBeChecked();
  // Safari は、クリックした radio にフォーカスを置かない
  plan("月払い").element().focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(plan("年払い")).toBeChecked();
  await expect.element(plan("年払い")).toHaveFocus();
  await page.getByText("無料").click();
  await expect.element(plan("無料")).toBeChecked();
});
