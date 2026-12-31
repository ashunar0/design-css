// tests/lib/composition.js が、本物の変換と同じイベントを送ることの確認。コンポーネントは使わない
import { expect, test } from "vitest";
import { compose, confirm, pressLikeSafari, pressWhileComposing } from "../lib/composition.js";

/** 入力欄を置いてフォーカスし、届いたイベントを記録する */
function record(...types) {
  document.body.innerHTML = "<input>";
  const input = document.querySelector("input");
  const events = [];
  for (const type of types)
    input.addEventListener(type, (event) => {
      const { key, keyCode, isComposing } = event;
      events.push(key ? [type, key, keyCode, isComposing] : [type, input.value]);
    });
  input.focus();
  return { input, events };
}

test("変換中の文字を変え、確定する", async () => {
  const { events } = record("compositionstart", "input", "compositionend");
  await compose("け");
  await compose("けい");
  await confirm("経");
  expect(events).toEqual([
    ["compositionstart", ""],
    ["input", "け"],
    ["input", "けい"],
    ["input", "経"],
    ["compositionend", "経"],
  ]);
});

test("変換を取り消す", async () => {
  const { input, events } = record("compositionend");
  await compose("け");
  await compose("");
  expect(events).toEqual([["compositionend", ""]]);
  expect(input.value).toBe("");
});

test("変換中の Enter で確定する", async () => {
  const { events } = record("keydown", "compositionend", "keyup");
  await compose("けい");
  await pressWhileComposing("Enter", () => confirm("経"));
  expect(events).toEqual([
    ["keydown", "Process", 229, true],
    ["compositionend", "経"],
    ["keyup", "Process", 229, false],
  ]);
});

test("Safari で変換を確定する Enter", () => {
  const { input, events } = record("keydown");
  pressLikeSafari(input);
  expect(events).toEqual([["keydown", "Enter", 229, false]]);
});
