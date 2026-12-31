// 改行とタブの扱いはブラウザが決めるので、3 つのブラウザで確認する。読み取りは共通のコードなので、React 版だけで動かす
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Controlled } from "./scenes";

/** 表計算ソフトのセルを貼り付けたときと同じ文字を、1 回で入力する。クリップボードは、同時に動くテストと共有される */
const paste = async (text) => {
  const field = page.getByRole("textbox", { name: "単価" });
  await field.fill("");
  await field.click();
  document.execCommand("insertText", false, text);
  await expect.poll(() => field.element().value).not.toBe("");
  return [document.querySelector("output").textContent, field.element().validationMessage];
};

test("1 つのセルを貼り付けると読み取り、2 つのセルの金額はつなげて読まない", async () => {
  mount(Controlled);
  expect(await paste("1,234,567\n")).toEqual(["1234567", ""]);
  expect(await paste("1,234\t\n")).toEqual(["1234", ""]);
  const error = ["", "数字を入力してください。"];
  expect(await paste("1,234\t5,678\n")).toEqual(error);
  expect(await paste("1,234\n5,678\n")).toEqual(error);
});
