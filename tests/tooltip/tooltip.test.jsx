import "@design-css/styles/tooltip.css";
import { mount } from "#lib";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { Basic } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
/** 表示している説明 */
const shown = () =>
  [...document.querySelectorAll('[role="tooltip"]:popover-open')].map((e) => e.textContent);
const moveAway = () => page.getByRole("main").hover({ position: { x: 600, y: 600 } });
const recalc = "合計を計算し直します。";

beforeEach(async () => {
  mount(Basic);
  await moveAway();
});

test("マウスを乗せると表示して説明に加え、離れると消える。フォーカスは動かさない", async () => {
  await button("再計算").hover();
  await expect.poll(shown).toEqual([recalc]);
  await expect.element(button("再計算")).toHaveAccessibleDescription(recalc);
  expect(document.activeElement).toBe(document.body);
  await moveAway();
  await expect.poll(shown).toEqual([]);
  await expect.element(button("再計算")).toHaveAccessibleDescription("");
});

test("ボタンを押すと消え、マウスが乗ったままでも表示し直さない", async () => {
  await button("再計算").hover();
  await expect.poll(shown).toEqual([recalc]);
  await button("再計算").click();
  await expect.poll(shown).toEqual([]);
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  expect(shown()).toEqual([]);
});

test("aria-label と同じ文は、2 回読み上げられないように説明に加えない", async () => {
  await button("削除").hover();
  await expect.poll(shown).toEqual(["削除"]);
  await expect.element(button("削除")).not.toHaveAttribute("aria-describedby");
});
