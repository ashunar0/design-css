// PasswordInput の基本の操作
import "@design-css/styles/password-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Login } from "./scenes";

test("ボタンで表示を切り替えても、入力欄のフォーカスとカーソルが残る", async () => {
  mount(Login);
  await expect.element(page.getByLabelText("パスワード", { exact: true })).toBeVisible();
  const input = document.querySelector("input");
  const button = page.getByRole("button", { name: /^パスワードを/ });
  await userEvent.fill(input, "secret");
  input.setSelectionRange(3, 3);
  await button.click();
  await expect.poll(() => input.type).toBe("text");
  await expect.element(button).toHaveAccessibleName("パスワードを非表示");
  await expect.element(input).toHaveFocus();
  expect([input.value, input.selectionStart]).toEqual(["secret", 3]);

  // Mac の Safari は、標準では Tab でボタンに移動しない
  await userEvent.keyboard(server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}");
  await expect.element(button).toHaveFocus();
  await userEvent.keyboard(" ");
  await expect.poll(() => input.type).toBe("password");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => input.type).toBe("text");
  expect(sent()).toBe("");
});
