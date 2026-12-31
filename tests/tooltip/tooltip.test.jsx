import "@design-css/styles/tooltip.css";
import { mount } from "#lib";
import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";
import { Basic, Delayed } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
/** 表示している説明 */
const shown = () =>
  [...document.querySelectorAll('[role="tooltip"]:popover-open')].map((e) => e.textContent);
const moveAway = () => page.getByRole("main").hover({ position: { x: 600, y: 600 } });
const recalc = "合計を計算し直します。";

const show = async (Scene) => {
  mount(Scene);
  await moveAway();
};

test("マウスを乗せると表示して説明に加え、離れると消える。フォーカスは動かさない", async () => {
  await show(Basic);
  await button("再計算").hover();
  await expect.poll(shown).toEqual([recalc]);
  await expect.element(button("再計算")).toHaveAccessibleDescription(recalc);
  expect(document.activeElement).toBe(document.body);
  await moveAway();
  await expect.poll(shown).toEqual([]);
  await expect.element(button("再計算")).toHaveAccessibleDescription("");
});

test("ボタンを押すと消え、マウスが乗ったままでも表示し直さない", async () => {
  await show(Basic);
  await button("再計算").hover();
  await expect.poll(shown).toEqual([recalc]);
  await button("再計算").click();
  await expect.poll(shown).toEqual([]);
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  expect(shown()).toEqual([]);
});

test("aria-label と同じ文は、2 回読み上げられないように説明に加えない", async () => {
  await show(Basic);
  await button("削除").hover();
  await expect.poll(shown).toEqual(["削除"]);
  await expect.element(button("削除")).not.toHaveAttribute("aria-describedby");
});

test("説明の上にマウスを移しても消えず、離れると消える", async () => {
  await show(Delayed);
  await button("再計算").hover();
  await expect.poll(shown).toEqual([recalc]);
  // 閉じるまでの時間を進める
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => vi.useRealTimers());
  await page.getByRole("tooltip").hover();
  await vi.advanceTimersByTimeAsync(300);
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  expect(shown()).toEqual([recalc]);
  await moveAway();
  await vi.advanceTimersByTimeAsync(300);
  await expect.poll(shown).toEqual([]);
});
