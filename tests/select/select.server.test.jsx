// Select のサーバーの HTML
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { Basic } from "./scenes";

test("動き始める前に送信しても、最初の値が送信される", () => {
  const html = toHtml(Basic);
  const [select] = html.match(/<select[^>]*>.*<\/select>/s);
  expect(select).toContain('name="fruit"');
  const chosen = select.match(/<option[^>]*selected[^>]*>/g);
  expect(chosen).toHaveLength(1);
  expect(chosen[0]).toContain('value="orange"');
});
