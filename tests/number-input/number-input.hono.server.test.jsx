// Hono 版だけの確認。React 版の name には signal を渡せない
import { toHtml } from "#server";
import { NumberInput } from "#ui/number-input";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";

// cd21568: 中身が空の signal を name に渡すと、送信用の欄ができていた
test("中身が空の signal を name に渡したら、送信用の欄を作らない", () => {
  const html = (name) => toHtml(() => <NumberInput aria-label="金額" name={signal(name)} />);
  expect(html(undefined)).not.toContain('type="hidden"');
  expect(html("amount")).toContain('type="hidden"');
});
