// DatePicker の基本の操作
import "@design-css/styles/date-picker.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { closed, focused, input, open, pressTrigger, select } from "./calendar";
import { Single } from "./scenes";

const field = input("支払期限");

test("キーボードで開いて移動し、選択すると閉じてボタンに戻る", async () => {
  mount(Single);
  await pressTrigger("支払期限", "{Enter}");
  expect(focused()).toBe("2026-12-28");
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(focused).toBe("2026-12-29");
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(focused).toBe("2027-01-05");
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveValue("2027/01/05");
  await closed();
  await expect.poll(focused).toBe("trigger");
});

test("マウスで選択し、外側のクリックと Esc で閉じる", async () => {
  mount(Single);
  await open("支払期限");
  await select("2026-12-10");
  await expect.element(field).toHaveValue("2026/12/10");
  await closed();
  await open("支払期限");
  await page.getByText("外側").click();
  await closed();
  await open("支払期限");
  await userEvent.keyboard("{Escape}");
  await closed();
  await expect.poll(focused).toBe("trigger");
  await expect.element(field).toHaveValue("2026/12/10");
});
