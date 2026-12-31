// Progress の値の計算と、読み上げに渡す内容
import { expect, test } from "vitest";
import { parse, withoutIds } from "../html/parse";
import { Composed, Named, Short, Values } from "./scenes";

test("範囲の外、0 / 0、小数、金額でも、画面と読み上げの値と、棒の幅が合う", () => {
  const values = [...parse(Values).querySelectorAll('[data-part="root"]')].map((root) => {
    const track = root.querySelector('[role="progressbar"]');
    const label = root.querySelector(`[id="${track.getAttribute("aria-labelledby")}"]`);
    return [
      label.textContent,
      track.getAttribute("aria-valuenow"),
      track.getAttribute("aria-valuetext"),
      root.querySelector('[data-part="value-text"]').textContent,
      track.firstElementChild.style.width,
    ];
  });
  expect(values).toEqual([
    ["途中", "40", "40%", "40%", "40%"],
    ["終わりがわからない", null, null, "", ""],
    ["範囲の外", "100", "100%", "100%", "100%"],
    ["0 / 0", "0", "0%", "0%", "0%"],
    ["小数", "62.5", "62.5%", "62.5%", "62.5%"],
    ["金額", "1200", "￥1,200", "￥1,200", "24%"],
  ]);
  const named = parse(Named).querySelector('[role="progressbar"]');
  expect(named.getAttribute("aria-label")).toBe("添付ファイルの送信");
  expect(named.hasAttribute("aria-labelledby")).toBe(false);
});

test("短い書き方は、組み立てる書き方と同じ HTML になる", () => {
  expect(withoutIds(Short)).toBe(withoutIds(Composed));
});
