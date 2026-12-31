// Input と Textarea の基本の操作
import "@design-css/styles/input.css";
import "@design-css/styles/textarea.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Basic, controls } from "./scenes";

test.each(["Input", "Textarea"])("%s に入力した文字が残り、変更が届く", async (name) => {
  mount(() => <Basic render={controls[name]} />);
  await page.getByLabelText("任せる").click();
  await userEvent.keyboard("{End}de");
  await page.getByLabelText("使う側が持つ").click();
  await userEvent.keyboard("{End}xy");
  await expect.element(page.getByLabelText("任せる")).toHaveValue("abcde");
  await expect.element(page.getByLabelText("使う側が持つ")).toHaveValue("abcxy");
  await expect.element(page.getByRole("status")).toHaveTextContent("abcde abcxy");
});
