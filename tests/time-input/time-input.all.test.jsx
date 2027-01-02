// TimeInput の入力、確定、送信
import "@design-css/styles/time-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { pressLikeSafari } from "../lib/composition.js";
import { Controlled, InForm } from "./scenes";

const field = page.getByRole("textbox", { name: "開始時刻" });
const status = page.getByRole("status").first();

test("欄を離れると 09:30 の形にそろえ、解釈できない文字は元の値に戻す", async () => {
  mount(Controlled);
  await field.fill("1445");
  // 入力の途中は、書き換えも通知もしない
  await expect.element(field).toHaveValue("1445");
  await expect.element(status).toHaveTextContent("09:30");
  await userEvent.tab();
  await expect.element(field).toHaveValue("14:45");
  await expect.element(status).toHaveTextContent("14:45");

  await field.fill("25:00");
  await userEvent.tab();
  await expect.element(field).toHaveValue("14:45");

  await field.fill("");
  await userEvent.tab();
  await expect.element(status).toHaveTextContent("未入力");
  await page.getByRole("button", { name: "午後にする" }).click();
  await expect.element(field).toHaveValue("13:00");
});

test("Enter は、1 回目で確定し、2 回目で送信する", async () => {
  mount(InForm);
  await field.fill("9時半");
  pressLikeSafari(field.element());
  await expect.element(field).toHaveValue("9時半");
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveValue("09:30");
  expect(sent()).toBe("");
  await userEvent.keyboard("{Enter}");
  await expect.poll(sent).toBe("start=09:30");
});

test("範囲の外の時刻は残して、送信できないようにする。リセットで最初の値に戻す", async () => {
  mount(InForm);
  await field.fill("20:00");
  await userEvent.tab();
  await expect.element(field).toHaveValue("20:00");
  expect(field.element().validationMessage).toBe("18:00 以前の時刻を入力してください。");
  await page.getByRole("button", { name: "送信" }).click();
  expect(sent()).toBe("");
  // Firefox では、欄を離れるまで、エラーの吹き出しがボタンに重なる。マウスを使わずに押す
  const press = (name) => page.getByRole("button", { name }).element().click();
  press("リセット");
  await expect.element(field).toHaveValue("10:00");
  await expect.poll(() => field.element().validationMessage).toBe("");
  press("送信");
  await expect.poll(sent).toBe("start=10:00");
});
