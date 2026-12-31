// サーバーで作る HTML。document がない Node.js で動かす
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Spaces } from "./scenes";

test("タブと中身が、値に空白を含んでいても id で結び付く", () => {
  expect(typeof document).toBe("undefined");
  const body = parse(Spaces);
  const [selected, other] = body.querySelectorAll('[role="tab"]');
  const [content, hidden] = body.querySelectorAll('[role="tabpanel"]');
  expect(content.textContent).toBe("選択中の中身");
  expect(selected.getAttribute("aria-controls")).toBe(content.id);
  expect(content.getAttribute("aria-labelledby")).toBe(selected.id);
  expect(content.id).not.toMatch(/\s/);
  // 隠れた中身には、読み上げソフトが移れない
  expect(other.hasAttribute("aria-controls")).toBe(false);
  expect(hidden.hasAttribute("hidden")).toBe(true);
});
