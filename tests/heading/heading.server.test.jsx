// Heading の要素と属性
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { Attributes, Levels, Sizes } from "./scenes";

const headings = (Scene) => [...parse(Scene).querySelectorAll('[data-scope="heading"]')];

test("レベルを指定しない場合は、大きさに合わせて h1・h2・h3 になる", () => {
  expect(headings(Sizes).map((e) => [e.tagName, e.dataset.size, e.textContent])).toEqual([
    ["H1", "lg", "経費申請"],
    ["H2", undefined, "承認待ちの申請"],
    ["H2", "md", "承認済みの申請"],
    ["H3", "sm", "営業部"],
  ]);
});

test("asChild で、大きさを変えずに h1 から h6 まで指定できる", () => {
  expect(headings(Levels).map((e) => [e.tagName, e.dataset.size])).toEqual(
    ["H1", "H2", "H3", "H4", "H5", "H6"].map((tag) => [tag, undefined]),
  );
});

test("id や class などの属性を、見出しの要素に渡す", () => {
  const [title, section] = headings(Attributes);
  expect([title.id, title.getAttribute("tabindex"), title.className]).toEqual([
    "title",
    "-1",
    "own",
  ]);
  expect([section.tagName, section.className, section.dataset.part]).toEqual([
    "H2",
    "slot child",
    "root",
  ]);
});
