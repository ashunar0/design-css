// サーバーで作る HTML。document がない Node.js で動かす
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { Fields } from "./scenes";

// 8545733: 数字と日付の欄で、入力した文字が自動修正された
test("数字と日付の欄では、自動修正をしない", () => {
  const inputs = toHtml(Fields).match(/<input [^>]*type="text"[^>]*>/g);
  expect(inputs).toHaveLength(2);
  for (const input of inputs) expect(input).toMatch(/ autocorrect="off"/i);
});
