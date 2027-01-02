// 日本語入力の変換。Chromium だけで動かす
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { compose, confirm, pressWhileComposing } from "../lib/composition.js";
import { Controlled } from "./scenes";

test("変換を確定する Enter では追加せず、次の Enter で追加する。読点は、確定したあとに分ける", async () => {
  mount(Controlled);
  const field = page.getByRole("textbox", { name: "キーワード" });
  const value = () => document.querySelector('[data-testid="value"]').textContent;
  await field.click();
  await compose("せいきゅうしょ");
  await compose("請求書");
  await pressWhileComposing("Enter", () => confirm("請求書"));
  await expect.element(field).toHaveValue("請求書");
  expect(value()).toBe("経費");
  await userEvent.keyboard("{Enter}");
  await expect.poll(value).toBe("経費|請求書");

  await compose("東京、大阪");
  await expect.element(field).toHaveValue("東京、大阪");
  await confirm("東京、大阪");
  await expect.poll(value).toBe("経費|請求書|東京|大阪");
  await expect.element(field).toHaveValue("");
});
