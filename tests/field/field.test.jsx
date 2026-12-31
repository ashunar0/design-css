// エラーの文の読み上げ
import "@design-css/styles/field.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Submit } from "./scenes";

// daca17d: Safari は、aria-live の要素を文と同時に足すと、読み上げない
test("エラーが出る前から空の要素を置き、同じ要素にエラーの文を入れる", async () => {
  mount(Submit);
  const find = () => document.querySelector('[data-part="error-text"]');
  await expect.poll(find).not.toBeNull();
  const before = find();
  expect([before.getAttribute("aria-live"), before.textContent, before.offsetHeight]).toEqual([
    "polite",
    "",
    0,
  ]);
  await page.getByRole("button", { name: "送信" }).click();
  await expect.element(page.getByText("入力してください")).toBeVisible();
  expect(find()).toBe(before);
});
