// Hono 版だけの確認
import "@design-css/styles/dialog.css";
import "@design-css/styles/input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Rerendered } from "./scenes";

// hono 5.0.3 は、描き直すたびに要素を入れ直し、1 文字入力しただけで Dialog が閉じた
test("入力のたびに親を描き直しても、モーダルとフォーカスが残る", async () => {
  mount(Rerendered);
  await page.getByRole("button", { name: "件名を入力" }).click();
  await page.getByLabelText("件名").click();
  await userEvent.keyboard("abc");
  await expect.element(page.getByRole("status")).toHaveTextContent("abc");
  await expect.element(page.getByLabelText("件名")).toHaveFocus();
  expect(document.querySelector("dialog").matches(":modal")).toBe(true);
});
