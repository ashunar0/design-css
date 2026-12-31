// focusFirstInvalid の、反映が遅れたときの動作とスクロール。React 版と Hono 版で同じ関数なので、1 回だけ確認する
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { focusFirstInvalid } from "../../packages/core/src/functions/focus-first-invalid";

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

test.each([
  ["前回のエラーが消えたら、次の欄に移り直す", { before: "a", after: "b", first: "a", last: "b" }],
  ["エラーがあとから表示されても移る", { before: "", after: "b", first: "", last: "b" }],
  [
    "利用者が入力を始めたら、移らない",
    { before: "a", after: "b", first: "a", last: "a", key: "x" },
  ],
  ["無効な欄には移らない", { before: "off", after: "off", first: "", last: "" }],
  ["エラーの欄がなければ、移らない", { before: "", after: "", first: "", last: "" }],
])("%s", async (_, { before, after, first, last, key }) => {
  document.body.innerHTML = '<div><input id="a"><input id="b"><input id="off" disabled></div>';
  const box = document.querySelector("div");
  const mark = (id) => {
    for (const input of box.children) input.ariaInvalid = String(input.id === id);
  };
  /** 画面の更新を待ってから移るので、その分だけ待つ */
  const settled = async () => {
    for (let count = 0; count < 3; count++) await nextFrame();
    return document.activeElement.id;
  };
  mark(before);
  focusFirstInvalid(box);
  expect(await settled()).toBe(first);
  if (key)
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  mark(after);
  expect(await settled()).toBe(last);
});

test("幅の狭い画面でも、ラベルが見える位置までスクロールする", async () => {
  await page.viewport(390, 700);
  document.body.innerHTML = `
    <div style="height: 1500px"></div>
    <label for="title" style="display: block">件名</label>
    <div style="height: 200px"></div>
    <input id="title" aria-invalid="true">
    <div style="height: 1500px"></div>`;
  scrollTo(0, 3000);
  focusFirstInvalid(document.body);
  await expect.element(page.getByLabelText("件名")).toHaveFocus();
  for (const element of [document.querySelector("label"), document.querySelector("input")]) {
    const { top, bottom } = element.getBoundingClientRect();
    expect(top).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThanOrEqual(innerHeight);
  }
});
