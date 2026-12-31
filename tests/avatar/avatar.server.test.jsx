// Avatar の文字と名前
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Names } from "./scenes";

test("名前の 1 文字目を、絵文字や「𠮷」でも欠けずに表示する。名前を付けたものだけを読み上げる", () => {
  const avatars = [...parse(Names).querySelectorAll('[data-part="root"]')];
  expect(
    avatars.map((e) => [e.textContent, e.getAttribute("role"), e.getAttribute("aria-hidden")]),
  ).toEqual([
    ["S", null, "true"],
    ["𠮷", null, "true"],
    ["🍊", null, "true"],
    ["", null, "true"],
    ["山", "img", null],
  ]);
});
