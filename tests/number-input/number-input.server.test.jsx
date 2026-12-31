// サーバーで作る HTML。document がない Node.js で動かす
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { States } from "./scenes";

test("桁区切り、数字のキーボード、単位の説明、読み取り専用、送信用の欄が HTML に含まれる", () => {
  const html = toHtml(States);
  const inputs = [...html.matchAll(/<input [^>]*>/g)].map(([tag]) => tag);
  const attribute = (tag, name) => tag.match(new RegExp(` ${name}="([^"]*)"`, "i"))?.[1];
  const has = (tag, name) => new RegExp(` ${name}(=|\\s|/|>)`, "i").test(tag);
  const fields = inputs.filter((tag) => attribute(tag, "type") === "text");

  expect(
    fields.map((tag) => [
      attribute(tag, "value"),
      attribute(tag, "inputmode"),
      has(tag, "readonly"),
    ]),
  ).toEqual([
    ["1,280,000", "numeric", false],
    ["12.5", "decimal", false],
    // iOS の数字のキーボードには、マイナスがない
    ["-1,234", undefined, false],
    ["10", "numeric", false],
    ["", "numeric", true],
  ]);
  const [unitId, note] = attribute(fields[0], "aria-describedby").split(" ");
  expect(html).toMatch(new RegExp(`<span [^>]*id="${unitId}"[^>]*>円</span>`));
  expect(note).toBe("note");
  expect(
    inputs
      .filter((tag) => attribute(tag, "type") === "hidden")
      .map((tag) => [attribute(tag, "name"), attribute(tag, "value"), has(tag, "disabled")]),
  ).toEqual([
    ["amount", "1280000", false],
    ["off", "10", true],
  ]);
});
