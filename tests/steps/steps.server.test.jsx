// Steps の、読み上げに渡す内容
import { expect, test } from "vitest";
import { parse, withoutIds } from "../html/parse";
import { Composed, Pressable, Short } from "./scenes";

/** 今の段階か、読み上げる文、要素の種類 */
const items = (Scene) =>
  [...parse(Scene).querySelectorAll('[data-part="trigger"]')].map((e) => [
    e.getAttribute("aria-current"),
    e.textContent,
    e.tagName,
  ]);

test("今の段階と、完了した段階を伝える。押せない段階は、ボタンにしない", () => {
  expect(items(Short)).toEqual([
    [null, "1ファイル選択完了", "SPAN"],
    ["step", "2内容確認", "SPAN"],
    [null, "3完了", "SPAN"],
  ]);
  expect(items(Pressable).map(([, , tag]) => tag)).toEqual(["BUTTON", "BUTTON", "BUTTON"]);
});

test("短い書き方は、組み立てる書き方と同じ HTML になる", () => {
  expect(withoutIds(Short)).toBe(withoutIds(Composed));
});
