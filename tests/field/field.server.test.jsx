// Field のサーバーの HTML
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { Invalid } from "./scenes";

// 中に補足文とエラー文があるかは、描いてみないとわからないので、両方を指しておく
test("動き始める前も、入力欄が、エラーの文・補足文・直接渡した説明を指す", () => {
  const html = toHtml(Invalid);
  const [input] = html.match(/<input[^>]*>/);
  expect(input).toContain('aria-describedby="mail-error-text mail-helper-text note"');
  for (const id of ["mail-error-text", "mail-helper-text"]) expect(html).toContain(`id="${id}"`);
});
