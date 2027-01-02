// Toggle の切り替え
import "@design-css/styles/toggle.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Controlled, States } from "./scenes";

const button = (name) => page.getByRole("button", { name });
const expectPressed = (name, pressed) =>
  expect.element(button(name)).toHaveAttribute("aria-pressed", String(pressed));

test("クリックと Enter と Space で切り替える", async () => {
  mount(States);
  await expectPressed("オン", true);
  await button("オフ").click();
  await expectPressed("オフ", true);
  button("オフ").element().focus();
  await userEvent.keyboard("{Enter}");
  await expectPressed("オフ", false);
  await userEvent.keyboard(" ");
  await expectPressed("オフ", true);
  await expect.element(button("無効")).toBeDisabled();
  await expect.element(button("検索")).toBeVisible();
});

test("Enter を押し続けても、1 回だけ切り替える", async () => {
  mount(States);
  button("オフ").element().focus();
  await userEvent.keyboard("{Enter>6/}");
  await expectPressed("オフ", true);
});

test("使う側が値を変えなければ、切り替わらない。フォームも送信しない", async () => {
  mount(Controlled);
  await button("使う側が持つ").click();
  await expectPressed("使う側が持つ", true);
  await button("断る").click();
  await button("止める").click();
  await expect.element(page.getByRole("status")).toHaveTextContent("true 1");
  await expectPressed("断る", false);
  await expectPressed("止める", false);
});
