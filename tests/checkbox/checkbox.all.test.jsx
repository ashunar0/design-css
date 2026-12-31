// Checkbox の基本の操作
import "@design-css/styles/checkbox.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Basic } from "./scenes";

test("クリック・ラベル・Space で切り替わり、オンなら値を送信する", async () => {
  mount(Basic);
  const news = page.getByRole("checkbox", { name: "お知らせ" });
  await news.click();
  await expect.element(news).toBeChecked();
  await page.getByText("お知らせ").click();
  await expect.element(news).not.toBeChecked();
  news.element().focus();
  await userEvent.keyboard(" ");
  await expect.element(news).toBeChecked();
  await page.getByRole("button", { name: "送信" }).click();
  await expect.poll(sent).toBe("news=weekly");
});
