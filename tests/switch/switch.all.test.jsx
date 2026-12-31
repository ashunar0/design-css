// Switch の基本の操作
import "@design-css/styles/switch.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Basic } from "./scenes";

test("Space とラベルで切り替わり、オンなら送信する", async () => {
  mount(Basic);
  const notify = page.getByRole("switch", { name: "通知" });
  await expect.element(notify).not.toBeChecked();
  notify.element().focus();
  await userEvent.keyboard(" ");
  await expect.element(notify).toBeChecked();
  await page.getByText("通知").click();
  await expect.element(notify).not.toBeChecked();
  await notify.click();
  await expect.element(notify).toBeChecked();
  await page.getByRole("button", { name: "送信" }).click();
  await expect.poll(sent).toBe("notify=on");
});
