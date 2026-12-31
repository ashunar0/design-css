// 番号と省略の並び。DOM を使わないので、Node.js だけで動かす
import { expect, test } from "vitest";
import { getPages } from "../../packages/core/src/pagination/get-pages";

test.each([
  ["収まるときは、すべて表示する", 1, 7, "1 2 3 4 5 6 7"],
  ["先頭の近くでは、末尾側だけを省略する", 4, 10, "1 2 3 4 5 … 10"],
  ["中央では、両側を省略する", 5, 10, "1 … 4 5 6 … 10"],
  ["末尾の近くでは、先頭側だけを省略する", 10, 10, "1 … 6 7 8 9 10"],
  ["隠れる番号が 1 つなら、省略しない", 7, 10, "1 … 6 7 8 9 10"],
])("%s", (_, page, total, expected) => {
  const pages = getPages(page, total, 1, 1);
  expect(pages.map((e) => (e.type === "page" ? e.value : "…")).join(" ")).toBe(expected);
});
