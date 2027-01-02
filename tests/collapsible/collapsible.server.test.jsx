// Collapsible の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Basic, States } from "./scenes";

test("details と summary で描き、JavaScript が動かないページでも開閉できる", () => {
  const root = parse(Basic).querySelector("details");
  expect([root.id, root.classList.contains("own"), root.open]).toEqual(["basic", true, false]);
  expect([...root.children].map((e) => [e.tagName, e.dataset.part])).toEqual([
    ["SUMMARY", "trigger"],
    ["DIV", "content"],
  ]);
});

test("最初に開いた状態と、無効の状態", () => {
  const [opened, disabled] = parse(States).querySelectorAll("details");
  expect([opened.open, disabled.open]).toEqual([true, false]);
  const attributes = (e) => [e.getAttribute("aria-disabled"), e.getAttribute("tabindex")];
  expect(attributes(opened.querySelector("summary"))).toEqual([null, null]);
  expect(attributes(disabled.querySelector("summary"))).toEqual(["true", "-1"]);
});
