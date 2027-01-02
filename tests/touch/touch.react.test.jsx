// 文字の大きさと、押せる範囲。CSS だけの確認なので、React 版だけで動かす。タッチ端末での文字は touch.react.touch.test.jsx
import "@design-css/styles/styles.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import hisui from "../../designs/hisui.css?inline";
import kohaku from "../../designs/kohaku.css?inline";
import { all, applyDesign, fields, nameOf, smallFields } from "./helpers";
import { Inputs, Targets } from "./scenes";

test("タッチ端末でなければ、入力欄と Select の文字を大きくしない", () => {
  applyDesign(hisui);
  mount(Inputs);
  // 10 種類の、xs・sm・md。lg と、文字の見えない PinInput は、もともと 16px
  expect(fields()).toHaveLength(40);
  expect(smallFields()).toHaveLength(27);
});

/** 中心から縦と横に 1px ずつずらして、押せる長さを測る。24px を超える分は測らない */
function pressableSize(target) {
  target.scrollIntoView({ block: "center" });
  // ラベルのあるものは、ラベルを含めた範囲を押せる
  const owner = target.closest("label") ?? target;
  const { x, y, width, height } = owner.getBoundingClientRect();
  const length = (dx, dy) =>
    Array.from({ length: 49 }, (_, i) => i - 24).filter((i) =>
      owner.contains(document.elementFromPoint(x + width / 2 + dx * i, y + height / 2 + dy * i)),
    ).length;
  return Math.min(length(1, 0), length(0, 1));
}

// 小さいボタンやチェックボックスは、押せる範囲が狭く、すばやく 2 回押すと画面が拡大された
test.each([
  ["hisui", hisui],
  ["kohaku", kohaku],
])("%s では、押せる範囲が 24px 以上で、2 回押しても拡大しない", (_, design) => {
  applyDesign(design);
  mount(Targets);
  const targets = all(
    'main :is(button, a[href], summary, [type="checkbox"], [data-part="item-control"])[data-scope]',
  ).filter((target) => target.checkVisibility({ visibilityProperty: true }) && !target.disabled);
  // 見本に並べたものが、すべて対象になっている。IconButton と FileUpload のボタンは button に含まれる
  expect([...new Set(targets.map(({ dataset }) => dataset.scope))]).toHaveLength(19);
  // 位置の端数の分だけ、短くなることがある
  const narrow = targets.filter((target) => pressableSize(target) < 23);
  expect(narrow.map((target) => [nameOf(target), pressableSize(target)])).toEqual([]);
  const zoomable = targets.filter((e) => getComputedStyle(e).touchAction !== "manipulation");
  expect(zoomable.map(nameOf)).toEqual([]);
});
