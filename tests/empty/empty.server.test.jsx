// Empty の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Parts, Plain } from "./scenes";

const parts = (Scene) =>
  [...parse(Scene).querySelectorAll('[data-scope="empty"]')].map((e) => [
    e.dataset.part,
    e.tagName,
  ]);

test("パーツと要素", () => {
  expect(parts(Parts)).toEqual([
    ["root", "DIV"],
    ["icon", "DIV"],
    ["title", "H3"],
    ["description", "P"],
    ["actions", "DIV"],
  ]);
  const root = parse(Parts).querySelector("#empty");
  expect([root.className, root.dataset.emphasis]).toEqual(["own", undefined]);
  // アイコンは飾りなので読み上げない
  expect(root.querySelector('[data-part="icon"]').getAttribute("aria-hidden")).toBe("true");
});

test("見出しのレベルを asChild で変えられる", () => {
  expect(parts(Plain)).toEqual([
    ["root", "DIV"],
    ["title", "H4"],
  ]);
  expect(parse(Plain).querySelector("h4").className).toBe("child");
});
