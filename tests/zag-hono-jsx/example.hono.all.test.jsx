// zag-hono-jsx の例（Select）。単独でも公開しているので、design-css の CSS を使わずに動くことを確認する
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Controlled } from "./select-scenes";

test("Zag.js の Select を、キーボードと、外からの変更で動かす", async () => {
  mount(Controlled);
  const trigger = page.getByRole("combobox", { name: "都市" });
  const isOpen = (value) => expect.element(trigger).toHaveAttribute("aria-expanded", `${value}`);
  const highlighted = () => document.querySelector("[data-highlighted]")?.textContent;
  /** 一覧の左端のずれと、ボタンの下端から一覧までの距離 */
  const placement = () => {
    const button = trigger.element().getBoundingClientRect();
    const list = document.querySelector('[data-part="content"]').getBoundingClientRect();
    return Math.abs(list.left - button.left) <= 1 && list.top - button.bottom;
  };
  await expect.element(trigger).toHaveTextContent("選択してください");
  await trigger.click();
  await isOpen(true);
  await expect.poll(placement).toBeGreaterThanOrEqual(0);
  expect(placement()).toBeLessThan(30);

  for (const name of ["東京", "大阪"]) {
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(highlighted).toBe(name);
  }
  await userEvent.keyboard("{Enter}");
  await isOpen(false);
  await expect.element(trigger).toHaveTextContent("大阪");
  await expect.element(page.getByRole("status")).toHaveTextContent("大阪");

  await page.getByRole("button", { name: "福岡に変更" }).click();
  await expect.element(trigger).toHaveTextContent("福岡");
  await trigger.click();
  await isOpen(true);
  await expect
    .poll(() => document.querySelector('[aria-selected="true"]')?.textContent)
    .toBe("福岡");
  await userEvent.keyboard("{Escape}");
  await isOpen(false);
});
