// Clipboard の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Buttons } from "./scenes";

test("文字がなければアイコンだけのボタン、あれば文字のボタンになる", () => {
  const root = parse(Buttons);
  const [icon, text, disabled] = root.querySelectorAll("button");
  expect([icon.getAttribute("aria-label"), icon.dataset.emphasis, icon.id]).toEqual([
    "番号をコピー",
    "ghost",
    "number",
  ]);
  expect(icon.classList.contains("own")).toBe(true);
  expect([text.textContent, text.hasAttribute("aria-label"), text.dataset.size]).toEqual([
    "リンクをコピー",
    false,
    "sm",
  ]);
  expect(disabled.disabled).toBe(true);
  // value は、ボタンの属性として HTML に書かない
  for (const button of root.querySelectorAll("button"))
    expect([button.type, button.hasAttribute("value")]).toEqual(["button", false]);
});

test("結果を読み上げる要素を、空のまま先に置く", () => {
  const all = [...parse(Buttons).querySelectorAll('[role="status"]')];
  expect(all.map((e) => e.textContent)).toEqual(["", "", "", ""]);
});
