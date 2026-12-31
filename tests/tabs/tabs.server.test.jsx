// サーバーで作る HTML。document がない Node.js で動かす
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { Uncontrolled } from "./scenes";

test("サーバーの HTML に、選択中のタブと中身が含まれる", () => {
  expect(typeof document).toBe("undefined");
  // React は、文字と式の間にコメントを入れる
  const html = toHtml(Uncontrolled).replaceAll("<!-- -->", "");
  expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
  expect(html).toContain("基本情報の中身");
});
