// Skeleton の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Shapes } from "./scenes";

test("読み上げず、class・style・id を渡せる", () => {
  const [shape, line] = parse(Shapes).querySelectorAll('[data-scope="skeleton"]');
  expect([shape, line].map((e) => e.getAttribute("aria-hidden"))).toEqual(["true", "true"]);
  // p や見出しの中に置いても、HTML として正しい
  expect([shape.tagName, shape.className, shape.dataset.text]).toEqual(["SPAN", "own", undefined]);
  expect([line.id, line.dataset.text, line.getAttribute("style")]).toEqual([
    "line",
    "",
    expect.stringContaining("120px"),
  ]);
});
