// Accordion の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Disabled, Multiple, Nested, Single, TooMany } from "./scenes";

const items = (Scene) => [...parse(Scene).querySelectorAll("details")];
const opened = (Scene) => items(Scene).map((e) => e.open);

test("1 つだけ開く場合は同じ name を付け、JavaScript が動かないページでもほかの項目が閉じる", () => {
  const names = items(Single).map((e) => e.getAttribute("name"));
  expect(new Set(names).size).toBe(1);
  expect(names[0]).toBeTruthy();
  expect(items(Multiple).map((e) => e.getAttribute("name"))).toEqual([null, null, null]);
});

test("入れ子の Accordion は、外側と別の name になる", () => {
  const [outer, innerX, innerY, outerB] = items(Nested).map((e) => e.getAttribute("name"));
  expect([outer, innerX]).toEqual([outerB, innerY]);
  expect(outer).not.toBe(innerX);
});

test("最初に開く項目。1 つだけ開く場合に 2 つ渡すと、先頭だけを開く", () => {
  expect(opened(Single)).toEqual([true, false, false]);
  expect(opened(TooMany)).toEqual([false, true, false]);
});

test("項目ごとの無効と、すべての無効", () => {
  const disabled = (Scene) =>
    [...parse(Scene).querySelectorAll("summary")].map((e) => e.getAttribute("aria-disabled"));
  expect(disabled(Single)).toEqual([null, null, "true"]);
  expect(disabled(Disabled)).toEqual(["true", "true", "true"]);
});
