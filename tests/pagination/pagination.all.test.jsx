// Pagination の基本の操作
import "@design-css/styles/pagination.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Controlled } from "./scenes";

const current = () => document.querySelector('[aria-current="page"]').textContent;

test("番号と「次へ」で移動し、最後のページでも「次へ」にフォーカスが残る", async () => {
  mount(Controlled);
  await page.getByRole("button", { name: "6 ページ目" }).click();
  await expect.poll(current).toBe("6");

  const next = page.getByRole("button", { name: "次のページ" });
  next.element().focus();
  for (const expected of ["7", "8", "9"]) {
    await userEvent.keyboard("{Enter}");
    await expect.poll(current).toBe(expected);
  }
  // c7de97f: Enter を押し続けると、押している間ずっとページが進んでいた。1 ページだけ進む
  await userEvent.keyboard("{Enter>6/}");
  await expect.poll(current).toBe("10");
  await expect.element(next).toHaveAttribute("aria-disabled", "true");
  await expect.element(next).toHaveFocus();

  await userEvent.keyboard("{Enter}");
  expect(current()).toBe("10");
  await expect.element(page.getByRole("status")).toHaveTextContent("5");
});
