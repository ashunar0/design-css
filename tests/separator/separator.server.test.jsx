// Separator の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Lines } from "./scenes";

test("標準では読み上げず、decorative={false} で role と向きを付ける", () => {
  const lines = [...parse(Lines).querySelectorAll('[data-scope="separator"]')];
  expect(lines.map((e) => [e.getAttribute("role"), e.getAttribute("aria-orientation")])).toEqual([
    [null, null],
    ["separator", null],
    [null, null],
    ["separator", "vertical"],
  ]);
  expect([lines[0].className, lines[0].id]).toEqual(["own", "line"]);
});
