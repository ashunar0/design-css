// PasswordInput の属性
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { States } from "./scenes";

test("ボタンは入力欄を指し、無効なら押せない。autocomplete は、標準が current-password", () => {
  const html = toHtml(States);
  const tags = (name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "g"));
  const [standard, fresh] = tags("input");
  expect(standard).toMatch(/autocomplete="current-password"/i);
  expect(fresh).toMatch(/autocomplete="new-password"/i);
  const [show, disabled] = tags("button");
  expect(show).toContain('aria-controls="standard"');
  expect(show).not.toContain("disabled");
  expect(disabled).toContain('aria-controls="new"');
  expect(disabled).toContain("disabled");
});
