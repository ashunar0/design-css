// タッチ端末での文字の大きさと、押せる範囲。CSS だけの確認なので、React 版だけで動かす
import "@design-css/styles/styles.css";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import hisui from "../../designs/hisui.css?inline";
import kohaku from "../../designs/kohaku.css?inline";
import { emulateTouch } from "../lib/device.js";
import { Inputs, Narrow, Targets } from "./scenes";

const applyDesign = (css) => {
  const style = document.head.appendChild(document.createElement("style"));
  style.textContent = css;
  onTestFinished(() => style.remove());
};
const all = (selector) => [...document.querySelectorAll(selector)];
const nameOf = ({ dataset }) => [dataset.scope, dataset.part].join("/");

// 8545733: iPhone の Safari は、文字が 16px 未満の欄にフォーカスすると、画面を拡大したまま戻さない
test("タッチ端末では、入力欄と Select の文字を 16px 以上にする", async () => {
  applyDesign(hisui);
  mount(Inputs);
  const fields =
    'input[data-scope]:not([type="hidden"]), textarea, [data-scope="select"][data-part="trigger"]';
  const small = () =>
    all(fields)
      .filter((field) => Number.parseFloat(getComputedStyle(field).fontSize) < 16)
      .map(nameOf);
  // 7 種類の、xs・sm・md。lg はもともと 16px
  expect(all(fields)).toHaveLength(28);
  expect(small()).toHaveLength(21);
  await emulateTouch();
  await expect.poll(small).toEqual([]);
});

test("タッチ端末の狭い枠に Select を 3 つ並べても、2 桁の数字が欠けない", async () => {
  applyDesign(hisui);
  onTestFinished(() => page.viewport(1280, 900));
  await page.viewport(390, 844);
  await emulateTouch();
  mount(Narrow);
  const texts = all('[data-scope="select"][data-part="value-text"]');
  await expect.poll(() => getComputedStyle(texts[0]).fontSize).toBe("16px");
  expect(texts.map((text) => [text.textContent, text.scrollWidth > text.clientWidth])).toEqual(
    Array(3).fill(["28", false]),
  );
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

// 8545733: 小さいボタンやチェックボックスは、押せる範囲が狭く、すばやく 2 回押すと画面が拡大された
test.each([
  ["hisui", hisui],
  ["kohaku", kohaku],
])("%s では、押せる範囲が 24px 以上で、2 回押しても拡大しない", (_, design) => {
  applyDesign(design);
  mount(Targets);
  const targets = all(
    'main :is(button, a[href], [type="checkbox"], [data-part="item-control"])[data-scope]',
  ).filter((target) => target.checkVisibility({ visibilityProperty: true }) && !target.disabled);
  // 見本に並べたものが、すべて対象になっている。IconButton と FileUpload のボタンは button に含まれる
  expect([...new Set(targets.map(({ dataset }) => dataset.scope))]).toHaveLength(14);
  // 位置の端数の分だけ、短くなることがある
  const narrow = targets.filter((target) => pressableSize(target) < 23);
  expect(narrow.map((target) => [nameOf(target), pressableSize(target)])).toEqual([]);
  const zoomable = targets.filter((e) => getComputedStyle(e).touchAction !== "manipulation");
  expect(zoomable.map(nameOf)).toEqual([]);
});
