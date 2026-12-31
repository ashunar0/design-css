// Pagination の値とリンク
import "@design-css/styles/pagination.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Controlled, Links, Refused, Slots } from "./scenes";

const current = () => document.querySelector('[aria-current="page"]').textContent;
const button = (name) => page.getByRole("button", { name });

test("件数が減ると最後のページになり、変更を断ると移動しない", async () => {
  mount(Controlled);
  const range = page.getByTestId("range");
  await expect.element(range).toHaveTextContent("81〜100");
  await button("30 件に絞り込む").click();
  await expect.element(range).toHaveTextContent("21〜30");
  expect(current()).toBe("2");
  await button("先頭に移動").click();
  await expect.element(range).toHaveTextContent("1〜20");
  expect(current()).toBe("1");

  document.body.replaceChildren();
  mount(Refused);
  await button("2 ページ目").click();
  expect(current()).toBe("1");
});

test("リンクにでき、端では移動しない", async () => {
  mount(Links);
  const link = (name) => page.getByRole("link", { name });
  await expect.element(link("1 ページ目")).toHaveAttribute("href", "#1-10");
  await expect.element(link("次のページ")).not.toHaveAttribute("href");
  await expect.element(link("次のページ")).toHaveAttribute("aria-disabled", "true");

  document.body.replaceChildren();
  mount(Slots);
  location.hash = "";
  const prev = page.getByText("前へ");
  await expect.element(prev).toHaveAttribute("aria-disabled", "true");
  prev.element().click();
  await button("2 ページ目").click();
  expect([current(), location.hash]).toEqual(["1", ""]);

  await page.getByText("次へ").click();
  await expect.poll(() => [current(), location.hash]).toEqual(["2", "#next"]);
  await expect.element(prev).not.toHaveAttribute("aria-disabled");
  location.hash = "";
});
