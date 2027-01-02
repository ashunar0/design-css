// タッチ端末での文字の大きさ。CSS だけの確認なので、React 版だけで動かす
import "@design-css/styles/styles.css";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import hisui from "../../designs/hisui.css?inline";
import { all, applyDesign, fields, smallFields } from "./helpers";
import { Inputs, Narrow } from "./scenes";

test("タッチ端末の環境で動いている", () => {
  expect(matchMedia("(pointer: coarse)").matches).toBe(true);
  expect(matchMedia("(hover: none)").matches).toBe(true);
});

// iPhone の Safari は、文字が 16px 未満の欄にフォーカスすると、画面を拡大したまま戻さない
test("入力欄と Select の文字を 16px 以上にする", () => {
  applyDesign(hisui);
  mount(Inputs);
  expect(fields()).toHaveLength(32);
  expect(smallFields()).toEqual([]);
});

test("狭い枠に Select を 3 つ並べても、2 桁の数字が欠けない", async () => {
  applyDesign(hisui);
  onTestFinished(() => page.viewport(1280, 900));
  await page.viewport(390, 844);
  mount(Narrow);
  const texts = all('[data-scope="select"][data-part="value-text"]');
  expect(getComputedStyle(texts[0]).fontSize).toBe("16px");
  expect(texts.map((text) => [text.textContent, text.scrollWidth > text.clientWidth])).toEqual(
    Array(3).fill(["28", false]),
  );
});
