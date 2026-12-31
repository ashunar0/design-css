// 使う側が open を管理する Combobox から離れたときの、フォーカスと入力欄の文字
import "@design-css/styles/combobox.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { holdFrames } from "../press/hold-frames";
import { Controlled, Refused } from "./scenes";

const input = page.getByRole("combobox", { name: "担当者" });
const isOpen = (value) => expect.element(input).toHaveAttribute("aria-expanded", `${value}`);

const frames = async () => {
  for (let frame = 0; frame < 5; frame++) await new Promise(requestAnimationFrame);
};

/** 文字を入力して一覧を開き、次のフレームが来る前に離れる */
async function leaveSoon(Scene, leave) {
  mount(Scene);
  const release = holdFrames();
  await input.fill("すずき");
  await isOpen(true);
  await leave();
  release();
  // Zag.js は、閉じたあとのフレームでフォーカスを移すことがある
  await frames();
}

// 49fc9b0・50fec8c: 移った先から、入力欄にフォーカスが戻った
test.each([
  ["Tab", () => userEvent.keyboard("{Tab}"), "次", "鈴木"],
  ["Shift+Tab", () => userEvent.keyboard("{Shift>}{Tab}{/Shift}"), "前", "佐藤"],
  ["Esc", () => userEvent.keyboard("{Escape}"), "担当者", "佐藤"],
])("開いた直後に %s で離れると閉じ、フォーカスが戻らない", async (_, leave, focused, text) => {
  await leaveSoon(Controlled, leave);
  await isOpen(false);
  await expect.element(page.getByLabelText(focused)).toHaveFocus();
  await expect.element(input).toHaveValue(text);
});

test("外側を押すと閉じ、押した欄からフォーカスが戻らない", async () => {
  mount(Controlled);
  await input.fill("すずき");
  await isOpen(true);
  // Zag.js は、開いてから数フレームたつまで、外側のクリックを見ない
  await frames();
  await page.getByLabelText("次").click();
  await isOpen(false);
  await frames();
  await expect.element(page.getByLabelText("次")).toHaveFocus();
  await expect.element(input).toHaveValue("佐藤");
});

test("閉じるのを断っても、Tab で移った先にフォーカスが残る", async () => {
  await leaveSoon(Refused, () => userEvent.keyboard("{Tab}"));
  await isOpen(true);
  await expect.element(page.getByLabelText("次")).toHaveFocus();
  await expect.element(input).toHaveValue("鈴木");
});

test("Tab で欄の中のボタンに移っても、閉じない", async () => {
  mount(Controlled);
  const clear = page.getByRole("button", { name: "選択を解除" });
  clear.element().tabIndex = 0;
  await input.fill("すずき");
  await isOpen(true);
  await userEvent.keyboard("{Tab}");
  await expect.element(clear).toHaveFocus();
  await frames();
  await isOpen(true);
});
