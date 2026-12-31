// PasswordInput の表示を隠す処理と、長押し
import "@design-css/styles/password-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Login, Nested } from "./scenes";

const button = (name) => page.getByRole("button", { name });
const input = () => document.querySelector("input");

// 表示したまま送信すると、ブラウザが、パスワードをふつうの入力の履歴に残すことがある
test("送信とリセットで隠す。1 回目の操作でも、label の中に置いても隠す", async () => {
  mount(Nested);
  await expect.poll(() => input()?.type).toBe("password");
  await userEvent.fill(input(), "secret");
  await button("パスワードを表示").click();
  await expect.poll(() => input().type).toBe("text");
  await button("送信").click();
  await expect.poll(() => [input().type, sent()]).toEqual(["password", "password=secret"]);
  await button("パスワードを表示").click();
  await expect.poll(() => input().type).toBe("text");
  await button("リセット").click();
  await expect.poll(() => [input().type, input().value]).toEqual(["password", ""]);
});

// c7de97f: 押し続けると、キーの繰り返しのたびに切り替わった
test("Enter を押し続けても、1 回だけ切り替える", async () => {
  mount(Login);
  await expect.element(button("パスワードを表示")).toBeVisible();
  const types = [];
  new MutationObserver(() => types.push(input().type)).observe(input(), {
    attributeFilter: ["type"],
  });
  button("パスワードを表示").element().focus();
  await userEvent.keyboard("{Enter>6/}");
  await expect.poll(() => types).toEqual(["text"]);
  // 続けて押し直すと、また切り替わる
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => types).toEqual(["text", "password"]);
});
