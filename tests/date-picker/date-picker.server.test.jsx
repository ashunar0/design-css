// サーバーで作る HTML。document がない Node.js で動かす
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { States } from "./scenes";

test("値、無効、読み取り専用、送信用の欄が HTML に含まれ、カレンダーは描かない", () => {
  const html = toHtml(States);
  /** 条件に合うタグの一覧 */
  const tags = (name, pattern) =>
    [...html.matchAll(new RegExp(`<${name} [^>]*>`, "g"))]
      .map(([tag]) => tag)
      .filter((tag) => pattern.test(tag));
  const attribute = (tag, name) => tag.match(new RegExp(` ${name}="([^"]*)"`, "i"))?.[1];
  const has = (tag, name) => new RegExp(` ${name}(=|\\s|/|>)`, "i").test(tag);

  expect(
    tags("input", /data-part="input"/).map((tag) => [
      attribute(tag, "value"),
      has(tag, "disabled"),
      has(tag, "readonly"),
    ]),
  ).toEqual([
    ["2026/12/28", false, false],
    ["", false, false],
    ["2026/12/24", false, false],
    ["2026/12/28", true, false],
    ["2026/12/28", false, true],
  ]);
  expect(
    tags("button", /data-part="trigger"/).map((tag) => [
      has(tag, "disabled"),
      has(tag, "data-readonly"),
    ]),
  ).toEqual([
    [false, false],
    [false, false],
    [true, false],
    [false, true],
  ]);
  expect(
    tags("input", /type="hidden"/).map((tag) => [
      attribute(tag, "name"),
      attribute(tag, "value"),
      attribute(tag, "form"),
      has(tag, "disabled"),
    ]),
  ).toEqual([
    ["issued", "2026-12-28", undefined, false],
    ["period", "", "other", false],
    ["period", "2026-12-24", "other", false],
    ["disabled", "2026-12-28", undefined, true],
  ]);
  expect(html).not.toContain('data-part="positioner"');
});
