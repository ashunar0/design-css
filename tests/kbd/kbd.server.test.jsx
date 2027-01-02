// Kbd の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Keys } from "./scenes";

test("kbd の要素に、class と title を渡せる", () => {
  const keys = [...parse(Keys).querySelectorAll("kbd")];
  expect(keys.map((e) => [e.textContent, e.className, e.title, e.dataset.scope])).toEqual([
    ["⌘", "own", "Command", "kbd"],
    ["K", "", "", "kbd"],
  ]);
});
