// 入力した文字の読み取り。DOM を使わないので、Node.js だけで動かす
import { expect, test } from "vitest";
import { formatNumber, parseNumber } from "../../packages/core/src/number-input/parse-number";

test.each([
  ["¥ 1,234 ", "1234"],
  ["　1,234 円　", "1234"],
  ["007", "7"],
  ["1234.00", "1234"],
  ["12345678901234567890123", "12345678901234567890123"],
])("「%s」を読み取る", (text, expected) => {
  expect(parseNumber(text, { unit: "円" })).toBe(expected);
});

test("桁区切りを付ける", () => {
  expect(formatNumber("1234567.5")).toBe("1,234,567.5");
});
